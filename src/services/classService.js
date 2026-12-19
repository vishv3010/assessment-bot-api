const prisma = require('../config/prisma');
const httpError = require('../utils/httpError');

const findClassOrFail = async (id, teacherId) => {
  const found = await prisma.class.findFirst({ where: { id, teacherId } });
  if (!found) throw httpError(404, 'Class not found');
  return found;
};

const getClasses = async (teacherId) => {
  return prisma.class.findMany({
    where: { teacherId },
    include: { _count: { select: { students: true } } },
    orderBy: { createdAt: 'desc' },
  });
};

const createClass = async (teacherId, { name, grade }) => {
  const teacher = await prisma.user.findUnique({ where: { id: teacherId } });
  return prisma.class.create({
    data: { name, grade, teacherId, schoolId: teacher?.schoolId ?? null },
  });
};

const addStudents = async (classId, teacherId, students) => {
  await findClassOrFail(classId, teacherId);

  const phones = students.map((s) => s.phone);
  const taken = await prisma.student.findMany({
    where: { phone: { in: phones } },
    select: { phone: true },
  });

  if (taken.length > 0) {
    const list = taken.map((s) => s.phone).join(', ');
    throw httpError(409, `Phone number already registered: ${list}`);
  }

  return prisma.student.createManyAndReturn({
    data: students.map((s) => ({ ...s, classId })),
  });
};

module.exports = { findClassOrFail, getClasses, createClass, addStudents };