const prisma = require('../config/prisma');

const getAllQuizzes = async () => {
  return prisma.quiz.findMany({
    orderBy: { createdAt: 'desc' },
  });
};

const getQuizById = async (id) => {
  return prisma.quiz.findUnique({
    where: { id },
    include: { questions: true },
  });
};

const createQuiz = async (title, subject, teacherId) => {
  return prisma.quiz.create({
    data: { title, subject, teacherId },
  });
};

const findQuizOrFail = async (id) => {
  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: { questions: true },
  });
  if (!quiz) throw httpError(404, 'Quiz not found');
  return quiz;
};

const updateQuiz = async (id, changes) => {
  const quiz = await findQuizOrFail(id);

  if (changes.status === 'PUBLISHED' && quiz.questions.length === 0) {
    throw httpError(400, 'Cannot publish a quiz with no questions');
  }

  return prisma.quiz.update({ where: { id }, data: changes });
};

const deleteQuiz = async (id) => {
  const quiz = await findQuizOrFail(id);

  if (quiz.status === 'PUBLISHED') {
    throw httpError(400, 'Only draft quizzes can be deleted');
  }

  await prisma.quiz.delete({ where: { id } });
};

const addQuestion = async (quizId, question) => {
  const quiz = await findQuizOrFail(quizId);

  if (quiz.status === 'PUBLISHED') {
    throw httpError(400, 'Cannot add questions to a published quiz');
  }

  return prisma.question.create({
    data: { ...question, quizId },
  });
};

module.exports = { getAllQuizzes, getQuizById, createQuiz, updateQuiz, deleteQuiz, addQuestion };