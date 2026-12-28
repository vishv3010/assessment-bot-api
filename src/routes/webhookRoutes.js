const express = require('express');
const webhookController = require('../controllers/webhookController');
const verifyWebhookSecret = require('../middleware/webhookAuth');
const validate = require('../middleware/validate');
const { webhookLimiter } = require('../middleware/rateLimit');
const { chatMessageSchema } = require('../validators/webhookSchemas');

const router = express.Router();

// Order: rate limit -> secret check -> body check -> controller
router.post(
  '/chat',
  webhookLimiter,
  verifyWebhookSecret,
  validate(chatMessageSchema),
  webhookController.receiveChatMessage
);

module.exports = router;
