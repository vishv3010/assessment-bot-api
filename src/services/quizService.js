const quizzes = [
  { id: 1, title: 'Fractions Basics', subject: 'Math', status: 'draft' },
  { id: 2, title: 'Plants and Sunlight', subject: 'Science', status: 'published' },
];

const getAllQuizzes = () => {
  return quizzes;
};

const getQuizById = (id) => {
  return quizzes.find((quiz) => quiz.id === id);
};
const createQuiz = (title, subject) => {
  const newQuiz = {
    id: quizzes.length + 1,
    title: title,
    subject: subject,
    status: 'draft',
  };

  quizzes.push(newQuiz);
  return newQuiz;
};
module.exports = { getAllQuizzes, getQuizById, createQuiz };

