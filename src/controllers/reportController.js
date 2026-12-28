const reportService = require('../services/reportService');
const httpError = require('../utils/httpError');

const parseId = (value, name = 'Id') => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw httpError(400, `${name} must be a positive number`);
  return id;
};

// ?assignmentId=3 is optional: without it, the report covers every assignment of the class
const parseOptionalAssignmentId = (query) => {
  if (query.assignmentId === undefined) return undefined;
  return parseId(query.assignmentId, 'assignmentId');
};

const classReport = async (req, res) => {
  const classId = parseId(req.params.id);
  const assignmentId = parseOptionalAssignmentId(req.query);
  const report = await reportService.getClassReport(classId, req.user.id, assignmentId);
  res.status(200).json({ success: true, data: report });
};

const topicReport = async (req, res) => {
  const classId = parseId(req.params.id);
  const assignmentId = parseOptionalAssignmentId(req.query);
  const report = await reportService.getTopicReport(classId, req.user.id, assignmentId);
  res.status(200).json({ success: true, data: report });
};

module.exports = { classReport, topicReport };
