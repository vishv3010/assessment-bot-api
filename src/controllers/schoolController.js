const schoolService = require('../services/schoolService');

const listSchools = async (req, res) => {
  const schools = await schoolService.getSchools();
  res.status(200).json({ success: true, data: schools });
};

const addSchool = async (req, res) => {
  const school = await schoolService.createSchool(req.body);
  res.status(201).json({ success: true, data: school });
};

module.exports = { listSchools, addSchool };
