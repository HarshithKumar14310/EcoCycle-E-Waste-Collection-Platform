const express = require('express');
const router = express.Router();
const {
  createRecyclingRecordSchema,
  createRecyclingRecord,
  listRecyclingRecords,
} = require('../controllers/recyclingController');
const { authenticate, requireApprovedRecycler } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.post('/records', requireApprovedRecycler, validate(createRecyclingRecordSchema), createRecyclingRecord);
router.get('/records', listRecyclingRecords);

module.exports = router;
