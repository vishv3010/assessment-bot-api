const assignmentService = require('../services/assignmentService');

const addAssignment = async (req, res) => {
  const assignment = await assignmentService.createAssignment(req.user.id, req.body);
  res.status(201).json({ success: true, data: assignment });
};

module.exports = { addAssignment };