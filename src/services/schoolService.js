const prisma = require('../config/prisma');

const getSchools = async () => {
  return prisma.school.findMany({ orderBy: { name: 'asc' } });
};

const createSchool = async ({ name, district }) => {
  return prisma.school.create({ data: { name, district } });
};

module.exports = { getSchools, createSchool };
