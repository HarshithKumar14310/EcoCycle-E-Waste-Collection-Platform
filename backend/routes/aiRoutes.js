const express = require('express');
const router = express.Router();
const { chatSchema, chatWithAgent } = require('../controllers/aiController');
const { validate } = require('../middleware/validate');

router.post('/chat', validate(chatSchema), chatWithAgent);

module.exports = router;
