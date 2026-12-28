const prisma = require('../config/prisma');
const httpError = require('../utils/httpError');
const { findClassOrFail } = require('./classService');

const WEAK_TOPIC_THRESHOLD = 60; // a topic below 60% correct counts as "weak"

// Rounds to 1 decimal place, e.g. 66.6666 -> 66.7
const round1 = (value) => Math.round(value * 10) / 10;

const average = (numbers) => {
  if (numbers.length === 0) return null;
  return round1(numbers.reduce((sum, n) => sum + n, 0) / numbers.length);
};

// Builds the "where" filter for assignments of this class, optionally just one assignment
const assignmentFilter = async (classId, assignmentId) => {
  if (assignmentId === undefined) return { classId };

  const found = await prisma.assignment.findFirst({ where: { id: assignmentId, classId } });
  if (!found) throw httpError(404, 'Assignment not found for this class');
  return { id: assignmentId, classId };
};

// GET /api/reports/classes/:id
// Class average, top 5 students and, per assignment, who has not attempted yet
const getClassReport = async (classId, teacherId, assignmentId) => {
  const foundClass = await findClassOrFail(classId, teacherId);
  const where = await assignmentFilter(classId, assignmentId);

  const students = await prisma.student.findMany({
    where: { classId },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });

  const assignments = await prisma.assignment.findMany({
    where,
    include: {
      quiz: { select: { title: true, _count: { select: { questions: true } } } },
      attempts: { select: { studentId: true, score: true, finishedAt: true } },
    },
    orderBy: { dueDate: 'asc' },
  });

  const allPercentages = [];
  const percentagesByStudent = new Map(); // studentId -> [percent, percent, ...]

  const assignmentSummaries = assignments.map((assignment) => {
    const totalQuestions = assignment.quiz._count.questions;
    const finished = assignment.attempts.filter((a) => a.finishedAt !== null);
    const startedIds = new Set(assignment.attempts.map((a) => a.studentId));
    const finishedIds = new Set(finished.map((a) => a.studentId));

    finished.forEach((attempt) => {
      const percent = totalQuestions > 0 ? (attempt.score / totalQuestions) * 100 : 0;
      allPercentages.push(percent);
      if (!percentagesByStudent.has(attempt.studentId)) percentagesByStudent.set(attempt.studentId, []);
      percentagesByStudent.get(attempt.studentId).push(percent);
    });

    return {
      assignmentId: assignment.id,
      quizTitle: assignment.quiz.title,
      dueDate: assignment.dueDate,
      averageScore: average(finished.map((a) => (totalQuestions > 0 ? (a.score / totalQuestions) * 100 : 0))),
      completed: finished.length,
      inProgress: students.filter((s) => startedIds.has(s.id) && !finishedIds.has(s.id)),
      notAttempted: students.filter((s) => !startedIds.has(s.id)),
    };
  });

  const topStudents = students
    .filter((s) => percentagesByStudent.has(s.id))
    .map((s) => ({
      studentId: s.id,
      name: s.name,
      averageScore: average(percentagesByStudent.get(s.id)),
      quizzesCompleted: percentagesByStudent.get(s.id).length,
    }))
    .sort((a, b) => b.averageScore - a.averageScore || a.name.localeCompare(b.name))
    .slice(0, 5);

  return {
    class: { id: foundClass.id, name: foundClass.name, grade: foundClass.grade },
    totalStudents: students.length,
    classAverage: average(allPercentages),
    attemptsCompleted: allPercentages.length,
    topStudents,
    assignments: assignmentSummaries,
  };
};

// GET /api/reports/classes/:id/topics
// Percentage of correct answers per topic, weakest topic first
const getTopicReport = async (classId, teacherId, assignmentId) => {
  const foundClass = await findClassOrFail(classId, teacherId);
  const where = await assignmentFilter(classId, assignmentId);

  const answers = await prisma.answer.findMany({
    where: { attempt: { assignment: where } },
    select: { isCorrect: true, question: { select: { topic: true } } },
  });

  const byTopic = new Map(); // topic -> { correct, total }
  answers.forEach(({ isCorrect, question }) => {
    const stats = byTopic.get(question.topic) || { correct: 0, total: 0 };
    stats.total += 1;
    if (isCorrect) stats.correct += 1;
    byTopic.set(question.topic, stats);
  });

  const topics = [...byTopic.entries()]
    .map(([topic, { correct, total }]) => ({
      topic,
      averageScore: round1((correct / total) * 100),
      correctAnswers: correct,
      totalAnswers: total,
    }))
    .sort((a, b) => a.averageScore - b.averageScore || a.topic.localeCompare(b.topic));

  return {
    class: { id: foundClass.id, name: foundClass.name, grade: foundClass.grade },
    weakTopicThreshold: WEAK_TOPIC_THRESHOLD,
    weakTopics: topics.filter((t) => t.averageScore < WEAK_TOPIC_THRESHOLD).map((t) => t.topic),
    topics,
  };
};

module.exports = { getClassReport, getTopicReport };
