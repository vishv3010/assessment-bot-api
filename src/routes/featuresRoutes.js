const path = require('path');
const express = require('express');
const { demoLimiter } = require('../middleware/rateLimit');

const router = express.Router();

// Lets the features page show the rate limit without locking anyone out of the real login
router.get('/limited', demoLimiter, (req, res) => {
  res.status(200).json({ success: true, data: { message: 'Allowed' } });
});

router.use(express.static(path.join(__dirname, '../../public/features')));

module.exports = router;
