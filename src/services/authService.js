const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const httpError = require('../utils/httpError');

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  schoolId: user.schoolId,
});

const register = async ({ name, email, password, schoolId }) => {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw httpError(409, 'Email already in use');

  if (schoolId !== undefined) {
    const school = await prisma.school.findUnique({ where: { id: schoolId } });
    if (!school) throw httpError(404, 'School not found');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: { name, email, passwordHash, role: 'TEACHER', schoolId },
  });

  return publicUser(user);
};

const login = async ({ email, password }) => {
  const user = await prisma.user.findUnique({ where: { email } });
  const passwordOk = user && (await bcrypt.compare(password, user.passwordHash));

  if (!passwordOk) throw httpError(401, 'Invalid email or password');

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

  return { token, user: publicUser(user) };
};
const me = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw httpError(404, 'User not found');
  return publicUser(user);
};
module.exports = { register, login, me };