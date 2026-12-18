const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Build a clean response with latest DB prices & totals
const formatCartResponse = (cart) => {
  const validItems = [];
  const warnings = [];
  let subtotal = 0;

  for (const item of cart.items) {
    if (!item.product) {
      warnings.push('A product in your cart is no longer available and should be removed.');
      continue;
    }

    const latestPrice = Number(item.product.price);
    const availableStock = Number(item.product.stock);
    const lineTotal = Math.round(latestPrice * item.quantity * 100) / 100;
    subtotal += lineTotal;

    if (item.quantity > availableStock) {
      warnings.push(
        `"${item.product.name}" only has ${availableStock} left in stock (your cart has ${item.quantity}).`
      );
    }

    validItems.push({
      product: item.product,
      quantity: item.quantity,
      unitPrice: latestPrice,
      lineTotal,
      inStock: item.quantity <= availableStock && availableStock > 0,
    });
  }

  subtotal = Math.round(subtotal * 100) / 100;

  return {
    items: validItems,
    subtotal,
    total: subtotal,
    warnings,
    totalQuantity: validItems.reduce((sum, i) => sum + i.quantity, 0),
  };
};

// GET /api/cart
const getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate({
      path: 'items.product',
      populate: { path: 'vendor', select: 'name storeName' },
    });

    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    res.json(formatCartResponse(cart));
  } catch (error) {
    next(error);
  }
};

// POST /api/cart  { productId, quantity }
const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    const qty = Number(quantity);

    if (!productId || !Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ message: 'Valid productId and positive integer quantity are required' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.stock <= 0) {
      return res.status(400).json({ message: `"${product.name}" is currently out of stock` });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const existingIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId.toString()
    );

    if (existingIndex > -1) {
      // Prevent duplicate entry: merge quantities while checking stock
      const newQty = cart.items[existingIndex].quantity + qty;
      if (newQty > product.stock) {
        return res.status(400).json({
          message: `Cannot add ${qty} more. Only ${product.stock} in stock (${cart.items[existingIndex].quantity} already in cart).`,
        });
      }
      cart.items[existingIndex].quantity = newQty;
    } else {
      if (qty > product.stock) {
        return res.status(400).json({
          message: `Only ${product.stock} units of "${product.name}" are available.`,
        });
      }
      cart.items.push({ product: product._id, quantity: qty });
    }

    await cart.save();
    await cart.populate({
      path: 'items.product',
      populate: { path: 'vendor', select: 'name storeName' },
    });

    res.status(200).json(formatCartResponse(cart));
  } catch (error) {
    next(error);
  }
};

// PUT /api/cart/:productId  { quantity }
const updateCartItem = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const qty = Number(req.body.quantity);

    if (!Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ message: 'Quantity must be a positive integer greater than zero' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (qty > product.stock) {
      return res.status(400).json({
        message: `Quantity cannot exceed available stock (${product.stock}).`,
      });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    const item = cart.items.find((i) => i.product.toString() === productId.toString());
    if (!item) {
      return res.status(404).json({ message: 'Product is not in your cart' });
    }

    item.quantity = qty;
    await cart.save();
    await cart.populate({
      path: 'items.product',
      populate: { path: 'vendor', select: 'name storeName' },
    });

    res.json(formatCartResponse(cart));
  } catch (error) {
    next(error);
  }
};

// DELETE /api/cart/:productId
const removeCartItem = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    cart.items = cart.items.filter((i) => i.product.toString() !== productId.toString());
    await cart.save();
    await cart.populate({
      path: 'items.product',
      populate: { path: 'vendor', select: 'name storeName' },
    });

    res.json(formatCartResponse(cart));
  } catch (error) {
    next(error);
  }
};

// DELETE /api/cart
const clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      cart.items = [];
      await cart.save();
    }
    res.json({ items: [], subtotal: 0, total: 0, warnings: [], totalQuantity: 0 });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
