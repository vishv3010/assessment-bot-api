require('dotenv').config();
const express = require('express');
const healthRoutes = require('./routes/healthRoutes');

const app = express();

app.use('/health', healthRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});