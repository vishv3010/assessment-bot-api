require('dotenv').config();
const express = require('express');
const healthRoutes = require('./routes/healthRoutes');
const quizRoutes = require('./routes/quizRoutes');

const app = express();
app.use(express.json());

app.use('/health', healthRoutes);
app.use('/api/quizzes', quizRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});