const { rateLimit } = require('express-rate-limit');

const tooMany = (req, res) => {
  res.status(429).json({ success: false, error: 'Too many requests, please try again later' });
};

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: tooMany,
});

const webhookLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: tooMany,
});

// Same limit as login, but a short window, so the features page can show it again and again
const demoLimiter = rateLimit({
  windowMs: 10 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: tooMany,
});

module.exports = { loginLimiter, webhookLimiter, demoLimiter };