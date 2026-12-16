const quizService = require('../services/quizService');

// Temporary until login exists (T10/T11): every quiz belongs to the seeded teacher
const TEMP_TEACHER_ID = 1;

const getQuizzes = async (req, res) => {
  const quizzes = await quizService.getAllQuizzes();
  res.status(200).json({ success: true, data: quizzes });
};

const getQuiz = async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    return res.status(400).json({ success: false, error: 'Quiz id must be a number' });
  }

  const quiz = await quizService.getQuizById(id);

  if (!quiz) {
    return res.status(404).json({ success: false, error: 'Quiz not found' });
  }

  res.status(200).json({ success: true, data: quiz });
};

const addQuiz = async (req, res) => {
  const { title, subject } = req.body;
  const newQuiz = await quizService.createQuiz(title, subject, TEMP_TEACHER_ID);
  res.status(201).json({ success: true, data: newQuiz });
};

module.exports = { getQuizzes, getQuiz, addQuiz };