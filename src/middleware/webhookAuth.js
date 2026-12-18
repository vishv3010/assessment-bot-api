const crypto = require('crypto');
const httpError = require('../utils/httpError');

const verifyWebhookSecret = (req, res, next) => {
  const received = req.headers['x-webhook-secret'] || '';
  const expected = process.env.WEBHOOK_SECRET || '';

  const a = Buffer.from(received);
  const b = Buffer.from(expected);

  if (!expected || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw httpError(401, 'Invalid webhook secret');
  }

  next();
};

module.exports = verifyWebhookSecret;