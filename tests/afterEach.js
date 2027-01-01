const prisma = require('../src/config/prisma');

afterAll(() => prisma.$disconnect());
