const quizService = require('../services/quizService');

const getQuizzes = (req, res) => {
  const quizzes = quizService.getAllQuizzes();
  res.status(200).json({ success: true, data: quizzes });
};

const getQuiz = (req, res) => {
  const id = Number(req.params.id);
  const quiz = quizService.getQuizById(id);

  if (!quiz) {
    return res.status(404).json({ success: false, error: 'Quiz not found' });
  }

  res.status(200).json({ success: true, data: quiz });
};
const addQuiz = (req, res) => {
  const { title, subject } = req.body;
  const newQuiz = quizService.createQuiz(title, subject);
  res.status(201).json({ success: true, data: newQuiz });
};
module.exports = { getQuizzes, getQuiz, addQuiz };