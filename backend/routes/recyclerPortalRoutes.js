const express = require('express');
const router = express.Router();
const {
  decisionSchema,
  statusUpdateSchema,
  updateRecyclerProfileSchema,
  getRecyclerDashboard,
  getRecyclerRequests,
  decideAssignedRequest,
  updateAssignedRequestStatus,
  updateRecyclerProfile,
  getRecyclerAnalytics,
} = require('../controllers/recyclerController');
const { authenticate, authorize, requireApprovedRecycler } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(authenticate, authorize('RECYCLER'));

router.get('/dashboard', getRecyclerDashboard);
router.put('/profile', validate(updateRecyclerProfileSchema), updateRecyclerProfile);

// Only approved recyclers can view/manage operational requests and analytics
router.get('/requests', requireApprovedRecycler, getRecyclerRequests);
router.patch(
  '/requests/:id/decision',
  requireApprovedRecycler,
  validate(decisionSchema),
  decideAssignedRequest
);
router.patch(
  '/requests/:id/status',
  requireApprovedRecycler,
  validate(statusUpdateSchema),
  updateAssignedRequestStatus
);
router.get('/analytics', requireApprovedRecycler, getRecyclerAnalytics);

module.exports = router;
