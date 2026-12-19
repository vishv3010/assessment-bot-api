const prisma = require('../config/prisma');
const httpError = require('../utils/httpError');
const { findClassOrFail } = require('./classService');

const createAssignment = async (teacherId, { quizId, classId, dueDate }) => {
  const quiz = await prisma.quiz.findFirst({ where: { id: quizId, teacherId } });
  if (!quiz) throw httpError(404, 'Quiz not found');
  if (quiz.status !== 'PUBLISHED') throw httpError(400, 'Only published quizzes can be assigned');

  await findClassOrFail(classId, teacherId);

  const existing = await prisma.assignment.findFirst({ where: { quizId, classId } });
  if (existing) throw httpError(409, 'This quiz is already assigned to this class');

  return prisma.assignment.create({
    data: { quizId, classId, dueDate },
  });
};

module.exports = { createAssignment };