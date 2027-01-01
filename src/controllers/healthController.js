const prisma = require('../config/prisma');

// Checks the server AND the database: SELECT 1 is the smallest possible query
const getHealth = async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ success: true, data: { status: 'running', database: 'connected' } });
  } catch (err) {
    console.error(err);
    res.status(503).json({ success: false, error: 'Database is not reachable' });
  }
};

module.exports = { getHealth };
