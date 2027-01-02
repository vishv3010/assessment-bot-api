require('dotenv').config({ quiet: true });
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API docs at http://localhost:${PORT}/api/docs`);
  console.log(`Demo chat at http://localhost:${PORT}/demo`);
  console.log(`Backend features at http://localhost:${PORT}/features`);
  console.log(`Split-screen demo at http://localhost:${PORT}/show`);
  console.log(`Teacher report at http://localhost:${PORT}/teacher`);
});
