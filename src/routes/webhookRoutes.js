const express = require('express');
const verifyWebhookSecret = require('../middleware/webhookAuth');
const { webhookLimiter } = require('../middleware/rateLimit');

const router = express.Router();

// Placeholder: the real chat logic comes in T14
router.post('/chat', webhookLimiter, verifyWebhookSecret, (req, res) => {
  res.status(200).json({ success: true, data: { reply: 'Webhook received' } });
});

module.exports = router;