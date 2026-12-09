const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const {
  placeOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  getSalesSummary,
} = require('../controllers/orderController');

const router = express.Router();

router.use(authenticate);

router.post('/', placeOrder);
router.get('/my', getMyOrders);
router.get('/summary', authorize('admin'), getSalesSummary);
router.get('/', authorize('admin'), getAllOrders);
router.get('/:id', getOrderById);
router.patch('/:id/status', authorize('admin'), updateOrderStatus);

module.exports = router;
