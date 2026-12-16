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

module.exports = { getAllQuizzes, getQuizById, createQuiz };