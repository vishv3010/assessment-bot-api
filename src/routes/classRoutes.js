const express = require('express');
const classController = require('../controllers/classController');
const validate = require('../middleware/validate');
const { authenticate, requireRole } = require('../middleware/auth');
const { createClassSchema, addStudentsSchema } = require('../validators/classSchemas');

const router = express.Router();

router.use(authenticate, requireRole('TEACHER'));

router.get('/', classController.listClasses);
router.post('/', validate(createClassSchema), classController.addClass);
router.post('/:id/students', validate(addStudentsSchema), classController.addStudents);

module.exports = router;