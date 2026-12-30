const express = require('express');
const router = express.Router();
const {
  createPickupSchema,
  updatePickupSchema,
  createPickupSchedule,
  listPickupSchedules,
  updatePickupSchedule,
} = require('../controllers/pickupController');
const { authenticate, requireApprovedRecycler } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.post('/', requireApprovedRecycler, validate(createPickupSchema), createPickupSchedule);
router.get('/', listPickupSchedules);
router.patch('/:id', validate(updatePickupSchema), updatePickupSchedule);

module.exports = router;
