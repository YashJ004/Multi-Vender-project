const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

// GET /api/admin/dashboard
const getDashboardStats = async (req, res, next) => {
  try {
    const [users, products, orders] = await Promise.all([
      User.find().select('-password').sort({ createdAt: -1 }),
      Product.find().populate('vendor', 'name email storeName').sort({ createdAt: -1 }),
      Order.find()
        .populate('customer', 'name email')
        .populate('items.vendor', 'name storeName')
        .sort({ createdAt: -1 }),
    ]);

    const totalRevenue = orders
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const lowStockProducts = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
    const outOfStockProducts = products.filter((p) => p.stock === 0).length;

    res.json({
      stats: {
        totalUsers: users.length,
        totalProducts: products.length,
        totalOrders: orders.length,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        lowStockProducts,
        outOfStockProducts,
      },
      users,
      products,
      orders,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats };
