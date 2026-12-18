const express = require('express');
const {
  checkout,
  getMyOrders,
  getVendorOrders,
  getOrderById,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/checkout', authorize('customer'), checkout);
router.get('/my-orders', authorize('customer'), getMyOrders);
router.get('/vendor/orders', authorize('vendor'), getVendorOrders);
router.get('/:id', getOrderById);
router.patch('/:id/status', updateOrderStatus);

module.exports = router;
