const express = require('express');
const quizController = require('../controllers/quizController');

const router = express.Router();

router.get('/', quizController.getQuizzes);
router.get('/:id', quizController.getQuiz);
router.post('/', quizController.addQuiz);
router.patch('/:id', quizController.editQuiz);
router.delete('/:id', quizController.removeQuiz);
router.post('/:id/questions', quizController.createQuestion);


module.exports = router;