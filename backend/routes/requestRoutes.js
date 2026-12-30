const express = require('express');
const router = express.Router();
const {
  createRequestSchema,
  assignRecyclerSchema,
  cancelRequestSchema,
  createRequest,
  getMyRequests,
  getRequestById,
  cancelRequest,
  assignRecyclerByUserOrAdmin,
} = require('../controllers/requestController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.post('/', authorize('USER'), validate(createRequestSchema), createRequest);
router.get('/my', authorize('USER'), getMyRequests);
router.get('/:id', getRequestById);
router.patch('/:id/cancel', authorize('USER', 'ADMIN'), validate(cancelRequestSchema), cancelRequest);
router.patch(
  '/:id/assign-recycler',
  authorize('USER', 'ADMIN'),
  validate(assignRecyclerSchema),
  assignRecyclerByUserOrAdmin
);

module.exports = router;
