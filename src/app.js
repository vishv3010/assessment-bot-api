// Builds the Express app. It does not start listening, so the tests can import it safely.
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const schoolRoutes = require('./routes/schoolRoutes');
const quizRoutes = require('./routes/quizRoutes');
const classRoutes = require('./routes/classRoutes');
const assignmentRoutes = require('./routes/assignmentRoutes');
const reportRoutes = require('./routes/reportRoutes');
const webhookRoutes = require('./routes/webhookRoutes');
const docsRoutes = require('./routes/docsRoutes');
const demoRoutes = require('./routes/demoRoutes');
const featuresRoutes = require('./routes/featuresRoutes');
const logger = require('./middleware/logger');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// On Render, requests pass through one proxy first. This lets the rate limiter see the real caller's IP.
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '10kb' }));
app.use(logger);

app.use('/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/schools', schoolRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/webhook', webhookRoutes);
app.use('/api/docs', docsRoutes);

// Teacher report page. The page itself is public, but its data needs a teacher login.
app.use('/teacher', express.static(path.join(__dirname, '../public/teacher')));

// Demo chat page: always on for local use. A live server must turn it on with DEMO_PAGE=true.
if (process.env.NODE_ENV !== 'production' || process.env.DEMO_PAGE === 'true') {
  app.use('/demo', demoRoutes);
  app.use('/features', featuresRoutes);
  app.use('/show', express.static(path.join(__dirname, '../public/show'))); // student and teacher side by side
}

app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

app.use(errorHandler);

module.exports = app;
