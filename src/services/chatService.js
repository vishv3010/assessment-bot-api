const prisma = require('../config/prisma');

const LETTERS = ['A', 'B', 'C', 'D'];

// ---------- Message text helpers ----------

// Builds the text for one question. It never includes correctIndex,
// because correct answers must never leave the server.
const formatQuestion = (question, number, total) => {
  const options = question.options.map((option, i) => `${LETTERS[i]}) ${option}`).join('\n');
  return `Q${number}/${total}: ${question.text}\n${options}\nReply with A, B, C or D.`;
};

// Turns "b", " B ", "b)" or "2" into an option index (0-3). Returns null if it isn't a valid answer.
const parseAnswer = (text) => {
  const cleaned = text.trim().toUpperCase().replace(/[).]/g, '');
  if (LETTERS.includes(cleaned)) return LETTERS.indexOf(cleaned);
  if (['1', '2', '3', '4'].includes(cleaned)) return Number(cleaned) - 1;
  return null;
};

// ---------- Database helpers ----------

const questionsInOrder = { orderBy: { id: 'asc' } };

// The attempt the student is in the middle of (started, not finished), with its quiz and questions
const findOpenAttempt = (studentId) => {
  return prisma.attempt.findFirst({
    where: { studentId, finishedAt: null },
    include: { assignment: { include: { quiz: { include: { questions: questionsInOrder } } } } },
    orderBy: { startedAt: 'asc' },
  });
};

// The next quiz this student should take: assigned to their class, published,
// not past its due date, and not attempted yet. The earliest due date comes first.
const findNextAssignment = (student) => {
  return prisma.assignment.findFirst({
    where: {
      classId: student.classId,
      dueDate: { gt: new Date() },
      quiz: { status: 'PUBLISHED' },
      attempts: { none: { studentId: student.id } },
    },
    include: { quiz: { include: { questions: questionsInOrder } } },
    orderBy: { dueDate: 'asc' },
  });
};

// ---------- The two main steps ----------

const startQuiz = async (student) => {
  const assignment = await findNextAssignment(student);

  if (!assignment || assignment.quiz.questions.length === 0) {
    return `Hi ${student.name}! You have no quizzes to take right now. Check back later.`;
  }

  try {
    await prisma.attempt.create({
      data: { studentId: student.id, assignmentId: assignment.id },
    });
  } catch (err) {
    // P2002 = unique rule broken: two messages arrived at once and an attempt already exists
    if (err.code !== 'P2002') throw err;
  }

  const { quiz } = assignment;
  const firstQuestion = formatQuestion(quiz.questions[0], 1, quiz.questions.length);
  return `Hi ${student.name}! Starting "${quiz.title}" (${quiz.questions.length} questions).\n\n${firstQuestion}`;
};

const answerQuestion = async (attempt, text) => {
  const { questions } = attempt.assignment.quiz;
  const total = questions.length;
  const index = attempt.currentQuestion;
  const question = questions[index];

  // Safety net: no question left (should not happen), so close the attempt
  if (!question) {
    await prisma.attempt.update({ where: { id: attempt.id }, data: { finishedAt: new Date() } });
    return `Quiz complete! Your score: ${attempt.score}/${total}.`;
  }

  const chosenIndex = parseAnswer(text);
  if (chosenIndex === null) {
    return `Please reply with A, B, C or D.\n\n${formatQuestion(question, index + 1, total)}`;
  }

  const isCorrect = chosenIndex === question.correctIndex;
  const isLast = index + 1 >= total;
  const newScore = attempt.score + (isCorrect ? 1 : 0);

  try {
    // Both writes succeed together or not at all
    await prisma.$transaction([
      prisma.answer.create({
        data: { attemptId: attempt.id, questionId: question.id, chosenIndex, isCorrect },
      }),
      prisma.attempt.update({
        where: { id: attempt.id },
        data: {
          score: newScore,
          currentQuestion: index + 1,
          finishedAt: isLast ? new Date() : null,
        },
      }),
    ]);
  } catch (err) {
    // P2002 = this question was already answered (a duplicate message). Just repeat where they are.
    if (err.code !== 'P2002') throw err;
    return 'We already got your answer to that question. Please wait for the next one.';
  }

  const feedback = isCorrect ? 'Correct! ✅' : 'Not quite. ❌';

  if (isLast) {
    return `${feedback}\n\nQuiz complete! Your score: ${newScore}/${total}. Well done!`;
  }

  return `${feedback}\n\n${formatQuestion(questions[index + 1], index + 2, total)}`;
};

// ---------- Entry point used by the webhook controller ----------

const handleMessage = async ({ from, text }) => {
  const student = await prisma.student.findUnique({ where: { phone: from } });

  if (!student) {
    return 'Sorry, this number is not registered. Please ask your teacher to add you.';
  }

  const attempt = await findOpenAttempt(student.id);

  if (!attempt) {
    return startQuiz(student);
  }

  return answerQuestion(attempt, text);
};

module.exports = { handleMessage, parseAnswer, formatQuestion };
