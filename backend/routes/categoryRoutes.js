const express = require('express');
const router = express.Router();
const {
  categorySchema,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.get('/', listCategories);
router.post('/', authenticate, authorize('ADMIN'), validate(categorySchema), createCategory);
router.put('/:id', authenticate, authorize('ADMIN'), validate(categorySchema), updateCategory);
router.delete('/:id', authenticate, authorize('ADMIN'), deleteCategory);

module.exports = router;
