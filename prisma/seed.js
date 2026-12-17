const prisma = require('../src/config/prisma');
const bcrypt = require('bcryptjs'); // NEW

async function main() {
  // Empty every table and restart ids at 1
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "answers", "attempts", "assignments", "questions", "quizzes", "students", "classes", "users", "schools" RESTART IDENTITY CASCADE;'
  );

  const demoHash = await bcrypt.hash('Demo@1234', 10); // NEW: fake demo password, local only

  const school = await prisma.school.create({
    data: { name: 'Sunrise Public School', district: 'Demo District' },
  });

  const teacher = await prisma.user.create({
    data: {
      name: 'Asha Teacher',
      email: 'teacher@example.com',
      passwordHash: demoHash, // CHANGED
      role: 'TEACHER',
      schoolId: school.id,
    },
  });

  await prisma.user.create({
    data: {
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash: demoHash, // CHANGED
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
    ],
  });

  await prisma.quiz.create({
    data: {
      title: 'Fractions Basics',
      subject: 'Math',
      status: 'PUBLISHED',
      teacherId: teacher.id,
      questions: {
        create: [
          { text: 'What is 1/2 + 1/4?', options: ['1/6', '3/4', '2/6', '1/8'], correctIndex: 1, topic: 'Adding fractions' },
          { text: 'Which is bigger: 2/3 or 3/5?', options: ['2/3', '3/5', 'Equal', 'Cannot tell'], correctIndex: 0, topic: 'Comparing fractions' },
        ],
      },
    },
  });

  await prisma.quiz.create({
    data: { title: 'Plants and Sunlight', subject: 'Science', teacherId: teacher.id },
  });

  console.log('Seed complete');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());