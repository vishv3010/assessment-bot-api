const quizService = require('../services/quizService');
const httpError = require('../utils/httpError');

const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id)) throw httpError(400, 'Id must be a number');
  return id;
};

const getQuizzes = async (req, res) => {
  const quizzes = await quizService.getAllQuizzes(req.user.id);
  res.status(200).json({ success: true, data: quizzes });
};

const getQuiz = async (req, res) => {
  const id = parseId(req.params.id);
  const quiz = await quizService.getQuizById(id, req.user.id);
  res.status(200).json({ success: true, data: quiz });
};

const addQuiz = async (req, res) => {
  const { title, subject } = req.body;
  const quiz = await quizService.createQuiz(title, subject, req.user.id);
  res.status(201).json({ success: true, data: quiz });
};

const editQuiz = async (req, res) => {
  const id = parseId(req.params.id);
  const { title, subject, status } = req.body;
  const quiz = await quizService.updateQuiz(id, req.user.id, { title, subject, status });
  res.status(200).json({ success: true, data: quiz });
};

const removeQuiz = async (req, res) => {
  const id = parseId(req.params.id);
  await quizService.deleteQuiz(id, req.user.id);
  res.status(200).json({ success: true, data: { id } });
};

const createQuestion = async (req, res) => {
  const quizId = parseId(req.params.id);
  const { text, options, correctIndex, topic } = req.body;
  const question = await quizService.addQuestion(quizId, req.user.id, { text, options, correctIndex, topic });
  res.status(201).json({ success: true, data: question });
};

module.exports = { getQuizzes, getQuiz, addQuiz, editQuiz, removeQuiz, createQuestion };