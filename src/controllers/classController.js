const classService = require('../services/classService');
const httpError = require('../utils/httpError');

const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id)) throw httpError(400, 'Id must be a number');
  return id;
};

const listClasses = async (req, res) => {
  const classes = await classService.getClasses(req.user.id);
  res.status(200).json({ success: true, data: classes });
};

const addClass = async (req, res) => {
  const created = await classService.createClass(req.user.id, req.body);
  res.status(201).json({ success: true, data: created });
};

const addStudents = async (req, res) => {
  const classId = parseId(req.params.id);
  const students = await classService.addStudents(classId, req.user.id, req.body.students);
  res.status(201).json({ success: true, data: students });
};

module.exports = { listClasses, addClass, addStudents };