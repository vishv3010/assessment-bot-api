const express = require('express');
const authController = require('../controllers/authController');
const validate = require('../middleware/validate');
const { authenticate, requireRole } = require('../middleware/auth');
const { registerSchema, loginSchema } = require('../validators/authSchemas');
const { loginLimiter } = require('../middleware/rateLimit');
const router = express.Router();
router.post('/login', loginLimiter, validate(loginSchema), authController.login);
router.post('/register', authenticate, requireRole('ADMIN'), validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.get('/me', authenticate, authController.me);

module.exports = router;