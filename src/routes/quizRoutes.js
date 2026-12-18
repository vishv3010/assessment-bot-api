const { authenticate, requireRole } = require('../middleware/auth');
const express = require('express');

const quizController = require('../controllers/quizController');
const validate = require('../middleware/validate');
const {
  createQuizSchema,
  updateQuizSchema,
  createQuestionSchema,
} = require('../validators/quizSchemas');

const router = express.Router();
router.use(authenticate, requireRole('TEACHER'));

router.get('/', quizController.getQuizzes);
router.get('/:id', quizController.getQuiz);
router.post('/', validate(createQuizSchema), quizController.addQuiz);
router.patch('/:id', validate(updateQuizSchema), quizController.editQuiz);
router.delete('/:id', quizController.removeQuiz);
router.post('/:id/questions', validate(createQuestionSchema), quizController.createQuestion);

module.exports = router;