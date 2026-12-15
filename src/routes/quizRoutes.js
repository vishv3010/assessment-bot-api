const express = require('express');
const quizController = require('../controllers/quizController');

const router = express.Router();

router.get('/', quizController.getQuizzes);
router.get('/:id', quizController.getQuiz);
router.post('/', quizController.addQuiz);

module.exports = router;