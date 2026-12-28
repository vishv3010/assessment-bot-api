const express = require('express');
const reportController = require('../controllers/reportController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireRole('TEACHER'));

router.get('/classes/:id', reportController.classReport);
router.get('/classes/:id/topics', reportController.topicReport);

module.exports = router;
