const express = require('express');
const {
  authenticate,
  optionalAuthenticate,
  authorize,
} = require('../middleware/auth');
const { uploadProductImage } = require('../middleware/upload');
const {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');

const router = express.Router();

router.get('/', optionalAuthenticate, listProducts);
router.get('/:id', getProductById);

router.post(
  '/',
  authenticate,
  authorize('admin'),
  uploadProductImage.single('image'),
  createProduct
);
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  uploadProductImage.single('image'),
  updateProduct
);
router.delete('/:id', authenticate, authorize('admin'), deleteProduct);

module.exports = router;
