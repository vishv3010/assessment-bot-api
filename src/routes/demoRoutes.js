const path = require('path');
const express = require('express');
const webhookController = require('../controllers/webhookController');
const validate = require('../middleware/validate');
const { webhookLimiter } = require('../middleware/rateLimit');
const { demoMessageSchema } = require('../validators/webhookSchemas');

const router = express.Router();

// The demo page can't hold the webhook secret, because anyone can read a page's code.
// So it uses this route instead, which only accepts the fake sample students.
router.post('/message', webhookLimiter, validate(demoMessageSchema), webhookController.receiveChatMessage);

// Serves index.html, style.css and chat.js
router.use(express.static(path.join(__dirname, '../../public/demo')));

module.exports = router;
