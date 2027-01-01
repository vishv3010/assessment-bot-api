const express = require('express');
const schoolController = require('../controllers/schoolController');
const validate = require('../middleware/validate');
const { authenticate, requireRole } = require('../middleware/auth');
const { createSchoolSchema } = require('../validators/schoolSchemas');

const router = express.Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/', schoolController.listSchools);
router.post('/', validate(createSchoolSchema), schoolController.addSchool);

module.exports = router;
