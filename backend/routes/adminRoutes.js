const express = require('express');
const router = express.Router();
const {
  recyclerApprovalSchema,
  adminAssignSchema,
  toggleUserStatusSchema,
  getAdminDashboard,
  listUsers,
  getUserById,
  toggleUserStatus,
  listAllRecyclers,
  decideRecyclerApproval,
  listAllRequests,
  assignRequestToRecycler,
  getAnalytics,
} = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', listUsers);
router.get('/users/:id', getUserById);
router.patch('/users/:id/status', validate(toggleUserStatusSchema), toggleUserStatus);
router.get('/recyclers', listAllRecyclers);
router.patch('/recyclers/:id/approval', validate(recyclerApprovalSchema), decideRecyclerApproval);
router.get('/requests', listAllRequests);
router.patch('/requests/:id/assign', validate(adminAssignSchema), assignRequestToRecycler);
router.get('/analytics', getAnalytics);

module.exports = router;
