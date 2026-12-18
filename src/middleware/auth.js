const jwt = require('jsonwebtoken');
const httpError = require('../utils/httpError');

const authenticate = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw httpError(401, 'Login required');
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw httpError(401, 'Invalid or expired token');
  }

  req.user = { id: payload.userId, role: payload.role };
  next();
};

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    throw httpError(403, 'You do not have permission to do this');
  }
  next();
};

module.exports = { authenticate, requireRole };