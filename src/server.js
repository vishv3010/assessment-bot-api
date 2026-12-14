require('dotenv').config();
const express = require('express');

const app = express();
 
app.get('/health', (req, res) => {
    res.status(200).json({ success: true, data: { status: 'running' } });

});


const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});