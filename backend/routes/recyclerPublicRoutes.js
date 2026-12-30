const express = require('express');
const router = express.Router();
const { listApprovedRecyclers, getRecyclerById } = require('../controllers/recyclerController');

router.get('/', listApprovedRecyclers);
router.get('/:id', getRecyclerById);

module.exports = router;
