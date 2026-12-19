const express = require('express');
const assignmentController = require('../controllers/assignmentController');
const validate = require('../middleware/validate');
const { authenticate, requireRole } = require('../middleware/auth');
const { createAssignmentSchema } = require('../validators/classSchemas');

const router = express.Router();

router.use(authenticate, requireRole('TEACHER'));

router.post('/', validate(createAssignmentSchema), assignmentController.addAssignment);

module.exports = router;