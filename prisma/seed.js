require('dotenv').config({ quiet: true });
const prisma = require('../src/config/prisma');
const bcrypt = require('bcryptjs');

const LOCAL_HOSTS = ['localhost', '127.0.0.1', 'db']; // "db" is the database inside Docker Compose

// This script deletes all data, and the demo password is public on GitHub.
// So any database that isn't local needs its own SEED_PASSWORD, set on purpose.
const getSeedPassword = () => {
  if (process.env.SEED_PASSWORD) {
    if (process.env.SEED_PASSWORD.length < 8) throw new Error('SEED_PASSWORD must be at least 8 characters');
    return process.env.SEED_PASSWORD;
  }
  const { hostname } = new URL(process.env.DATABASE_URL);
  if (!LOCAL_HOSTS.includes(hostname)) {
    throw new Error('This is not a local database. Set SEED_PASSWORD to confirm you want to erase and refill it.');
  }
  return 'Demo@1234';
};

async function main() {
  const password = getSeedPassword();

  // Empty every table and restart ids at 1
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "answers", "attempts", "assignments", "questions", "quizzes", "students", "classes", "users", "schools" RESTART IDENTITY CASCADE;'
  );

  const demoHash = await bcrypt.hash(password, 10);

  const school = await prisma.school.create({
    data: { name: 'Sunrise Public School', district: 'Demo District' },
  });

  const teacher = await prisma.user.create({
    data: {
      name: 'Asha Teacher',
      email: 'teacher@example.com',
      passwordHash: demoHash,
      role: 'TEACHER',
      schoolId: school.id,
    },
  });

  await prisma.user.create({
    data: {
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash: demoHash,
      role: 'ADMIN',
    },
  });

  const mathClass = await prisma.class.create({
    data: { name: '6A', grade: 6, teacherId: teacher.id, schoolId: school.id },
  });

  await prisma.student.createMany({
    data: [
      { name: 'Student One', phone: '+910000000001', classId: mathClass.id },
      { name: 'Student Two', phone: '+910000000002', classId: mathClass.id },
      { name: 'Student Three', phone: '+910000000003', classId: mathClass.id },
      { name: 'Student Four', phone: '+910000000004', classId: mathClass.id },
      { name: 'Student Five', phone: '+910000000005', classId: mathClass.id },
      { name: 'Student Six', phone: '+910000000006', classId: mathClass.id },
      { name: 'Student Seven', phone: '+910000000007', classId: mathClass.id },
      { name: 'Student Eight', phone: '+910000000008', classId: mathClass.id },
    ],
  });

  const fractionsQuiz = await prisma.quiz.create({
    data: {
      title: 'Fractions Basics',
      subject: 'Math',
      status: 'PUBLISHED',
      teacherId: teacher.id,
      questions: {
        create: [
          { text: 'What is 1/2 + 1/4?', options: ['1/6', '3/4', '2/6', '1/8'], correctIndex: 1, topic: 'Adding fractions' },
          { text: 'Which is bigger: 2/3 or 3/5?', options: ['2/3', '3/5', 'Equal', 'Cannot tell'], correctIndex: 0, topic: 'Comparing fractions' },
          { text: 'What is 2/5 + 1/5?', options: ['3/10', '3/5', '2/25', '1/5'], correctIndex: 1, topic: 'Adding fractions' },
          { text: 'Which is smallest: 1/2, 1/3 or 1/8?', options: ['1/2', '1/3', '1/8', 'All equal'], correctIndex: 2, topic: 'Comparing fractions' },
        ],
      },
    },
    include: { questions: { orderBy: { id: 'asc' } } },
  });

  await prisma.quiz.create({
    data: { title: 'Plants and Sunlight', subject: 'Science', teacherId: teacher.id },
  });

  // Assign the published quiz to class 6A, due in 30 days, so the chat webhook works straight away
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 30);

  const assignment = await prisma.assignment.create({
    data: { quizId: fractionsQuiz.id, classId: mathClass.id, dueDate },
  });

  // Students 4-8 have already finished (fake answers), so the reports have something to show.
  // Students 1-3 have not started, so you can play the quiz as them.
  const finishedAnswers = {
    '+910000000004': [1, 0, 1, 2],
    '+910000000005': [1, 1, 1, 2],
    '+910000000006': [1, 1, 1, 0],
    '+910000000007': [1, 1, 0, 0],
    '+910000000008': [1, 0, 1, 0],
  };

  for (const [phone, choices] of Object.entries(finishedAnswers)) {
    const student = await prisma.student.findUnique({ where: { phone } });
    const answers = fractionsQuiz.questions.map((question, i) => ({
      questionId: question.id,
      chosenIndex: choices[i],
      isCorrect: choices[i] === question.correctIndex,
    }));

    await prisma.attempt.create({
      data: {
        studentId: student.id,
        assignmentId: assignment.id,
        score: answers.filter((a) => a.isCorrect).length,
        currentQuestion: answers.length,
        finishedAt: new Date(),
        answers: { create: answers },
      },
    });
  }

  console.log('Seed complete');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());