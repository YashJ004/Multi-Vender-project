const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Order = require('../models/Order');

// Valid forward-only status transition map
const ALLOWED_TRANSITIONS = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

// Rollback helper if a multi-item atomic checkout partially decrements stock
const rollbackStock = async (decremented) => {
  await Promise.all(
    decremented.map((entry) =>
      Product.findByIdAndUpdate(entry.productId, { $inc: { stock: entry.quantity } })
    )
  );
};

// POST /api/orders/checkout
const checkout = async (req, res, next) => {
  const decremented = [];

  try {
    const { shippingAddress } = req.body;
    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.postalCode ||
      !shippingAddress.phone
    ) {
      return res.status(400).json({ message: 'Complete shipping address is required' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }

    const orderItems = [];
    let totalAmount = 0;

    // Step 1: Validate every cart item and atomically decrement stock using conditional updates.
    // MongoDB executes findOneAndUpdate atomically per document, preventing overselling even under concurrency.
    for (const cartItem of cart.items) {
      if (!Number.isInteger(cartItem.quantity) || cartItem.quantity <= 0) {
        await rollbackStock(decremented);
        return res.status(400).json({ message: 'Invalid quantity detected in cart' });
      }

      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: cartItem.product,
          stock: { $gte: cartItem.quantity },
        },
        {
          $inc: { stock: -cartItem.quantity },
        },
        { new: true }
      );

      if (!updatedProduct) {
        await rollbackStock(decremented);
        const current = await Product.findById(cartItem.product);
        if (!current) {
          return res.status(404).json({ message: 'A product in your cart no longer exists' });
        }
        return res.status(409).json({
          message: `Insufficient stock for "${current.name}". Only ${current.stock} available.`,
        });
      }

      decremented.push({ productId: updatedProduct._id, quantity: cartItem.quantity });

      // Always calculate price from the live database document (never trust client price)
      const latestPrice = Number(updatedProduct.price);
      const lineTotal = Math.round(latestPrice * cartItem.quantity * 100) / 100;
      totalAmount += lineTotal;

      orderItems.push({
        product: updatedProduct._id,
        vendor: updatedProduct.vendor,
        name: updatedProduct.name,
        priceAtPurchase: latestPrice,
        quantity: cartItem.quantity,
        lineTotal,
      });
    }

    totalAmount = Math.round(totalAmount * 100) / 100;

    // Step 2: Create the order with PENDING status
    const order = await Order.create({
      customer: req.user._id,
      items: orderItems,
      totalAmount,
      status: 'PENDING',
      shippingAddress,
      statusHistory: [{ status: 'PENDING', updatedBy: req.user._id, updatedAt: new Date() }],
    });

    // Step 3: Clear cart only after order succeeds
    cart.items = [];
    await cart.save();

    res.status(201).json({ order });
  } catch (error) {
    if (decremented.length > 0) {
      await rollbackStock(decremented).catch(() => {});
    }
    next(error);
  }
};

// GET /api/orders/my-orders
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ customer: req.user._id })
      .populate('items.vendor', 'name storeName')
      .sort({ createdAt: -1 });
    res.json({ orders });
  } catch (error) {
    next(error);
  }
};

// GET /api/orders/vendor/orders (Vendor sees orders containing their products)
const getVendorOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ 'items.vendor': req.user._id })
      .populate('customer', 'name email')
      .populate('items.vendor', 'name storeName')
      .sort({ createdAt: -1 });
    res.json({ orders });
  } catch (error) {
    next(error);
  }
};

// GET /api/orders/:id
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'name email')
      .populate('items.vendor', 'name storeName');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const userId = req.user._id.toString();
    const isCustomerOwner = order.customer._id.toString() === userId;
    const isVendorInOrder = order.items.some((i) => i.vendor._id.toString() === userId);
    const isAdmin = req.user.role === 'admin';

    if (!isCustomerOwner && !isVendorInOrder && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    res.json({ order });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/orders/:id/status  { status }
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status: newStatus } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const userId = req.user._id.toString();
    const role = req.user.role;
    const isCustomerOwner = order.customer.toString() === userId;
    const isVendorInOrder = order.items.some((i) => i.vendor.toString() === userId);

    // Authorization check
    if (role === 'customer') {
      if (!isCustomerOwner) {
        return res.status(403).json({ message: 'You can only manage your own orders' });
      }
      if (newStatus !== 'CANCELLED' || order.status !== 'PENDING') {
        return res.status(403).json({ message: 'Customers can only cancel their own PENDING orders' });
      }
    } else if (role === 'vendor') {
      if (!isVendorInOrder) {
        return res.status(403).json({ message: 'You can only manage orders containing your products' });
      }
    } else if (role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized to update order status' });
    }

    // Validate status transition
    const allowedNext = ALLOWED_TRANSITIONS[order.status] || [];
    if (!allowedNext.includes(newStatus)) {
      return res.status(400).json({
        message: `Invalid status transition from ${order.status} to ${newStatus}`,
      });
    }

    // Restore product stock when an eligible order (PENDING or CONFIRMED) is cancelled
    if (newStatus === 'CANCELLED') {
      await Promise.all(
        order.items.map((item) =>
          Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } })
        )
      );
    }

    order.status = newStatus;
    order.statusHistory.push({
      status: newStatus,
      updatedBy: req.user._id,
      updatedAt: new Date(),
    });
    await order.save();

    res.json({ order });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  checkout,
  getMyOrders,
  getVendorOrders,
  getOrderById,
  updateOrderStatus,
};
