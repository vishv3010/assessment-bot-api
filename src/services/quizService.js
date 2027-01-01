const prisma = require('../config/prisma');
const httpError = require('../utils/httpError');

const getAllQuizzes = async (teacherId) => {
  return prisma.quiz.findMany({
    where: { teacherId },
    orderBy: { createdAt: 'desc' },
  });
};

const findQuizOrFail = async (id, teacherId) => {
  const quiz = await prisma.quiz.findFirst({
    where: { id, teacherId },
    include: { questions: true },
  });
  if (!quiz) throw httpError(404, 'Quiz not found');
  return quiz;
};

const getQuizById = async (id, teacherId) => {
  return findQuizOrFail(id, teacherId);
};

const createQuiz = async (title, subject, teacherId) => {
  return prisma.quiz.create({
    data: { title, subject, teacherId },
  });
};

const updateQuiz = async (id, teacherId, changes) => {
  const quiz = await findQuizOrFail(id, teacherId);

  if (changes.status === 'PUBLISHED' && quiz.questions.length === 0) {
    throw httpError(400, 'Cannot publish a quiz with no questions');
  }

  if (changes.status === 'DRAFT') {
    const assigned = await prisma.assignment.count({ where: { quizId: id } });
    if (assigned > 0) throw httpError(400, 'An assigned quiz cannot go back to draft');
  }

  return prisma.quiz.update({ where: { id }, data: changes });
};

const deleteQuiz = async (id, teacherId) => {
  const quiz = await findQuizOrFail(id, teacherId);

  if (quiz.status === 'PUBLISHED') {
    throw httpError(400, 'Only draft quizzes can be deleted');
  }

  await prisma.quiz.delete({ where: { id } });
};

const addQuestion = async (quizId, teacherId, question) => {
  const quiz = await findQuizOrFail(quizId, teacherId);

  if (quiz.status === 'PUBLISHED') {
    throw httpError(400, 'Cannot add questions to a published quiz');
  }

  return prisma.question.create({
    data: { ...question, quizId },
  });
};

module.exports = { getAllQuizzes, getQuizById, createQuiz, updateQuiz, deleteQuiz, addQuestion };