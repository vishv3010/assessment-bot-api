const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');

const PASSWORD = 'Test@1234';

const resetDb = async () => {
  const [{ name }] = await prisma.$queryRaw`SELECT current_database()::text AS name`;
  if (!name.endsWith('_test')) throw new Error(`Refusing to erase "${name}": not a test database`);
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "answers", "attempts", "assignments", "questions", "quizzes", "students", "classes", "users", "schools" RESTART IDENTITY CASCADE;'
  );
};

const tokenFor = (user) => jwt.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET);

// Small starting world: two teachers, one admin, a class with 3 students and an assigned 2-question quiz
const createWorld = async () => {
  await resetDb();
  const passwordHash = await bcrypt.hash(PASSWORD, 4); // low cost = faster tests
  const school = await prisma.school.create({ data: { name: 'Test School', district: 'Test District' } });
  const addUser = (name, role) =>
    prisma.user.create({ data: { name, email: `${name}@example.com`, passwordHash, role, schoolId: school.id } });

  const teacher = await addUser('teacher', 'TEACHER');
  const otherTeacher = await addUser('other', 'TEACHER');
  const admin = await addUser('admin', 'ADMIN');

  const klass = await prisma.class.create({ data: { name: '6A', grade: 6, teacherId: teacher.id } });
  const students = await prisma.student.createManyAndReturn({
    data: [1, 2, 3].map((n) => ({ name: `Student ${n}`, phone: `+91000000000${n}`, classId: klass.id })),
  });

  const quiz = await prisma.quiz.create({
    data: {
      title: 'Fractions', subject: 'Math', status: 'PUBLISHED', teacherId: teacher.id,
      questions: {
        create: [
          { text: 'What is 1/2 + 1/4?', options: ['1/6', '3/4', '2/6', '1/8'], correctIndex: 1, topic: 'Adding' },
          { text: 'Which is bigger?', options: ['2/3', '3/5', 'Equal', 'Cannot tell'], correctIndex: 0, topic: 'Comparing' },
        ],
      },
    },
  });
  const draft = await prisma.quiz.create({ data: { title: 'Plants', subject: 'Science', teacherId: teacher.id } });
  const assignment = await prisma.assignment.create({
    data: { quizId: quiz.id, classId: klass.id, dueDate: new Date(Date.now() + 86400000) },
  });

  return {
    school, teacher, admin, klass, students, quiz, draft, assignment,
    teacherToken: tokenFor(teacher), otherToken: tokenFor(otherTeacher), adminToken: tokenFor(admin),
  };
};

// api('post', '/api/quizzes', token).send({...})
const api = (method, url, token) => {
  const req = request(app)[method](url);
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
};

const chat = (from, text, secret = process.env.WEBHOOK_SECRET) =>
  request(app).post('/api/webhook/chat').set('x-webhook-secret', secret).send({ from, text });

module.exports = { api, chat, createWorld, prisma, PASSWORD };
