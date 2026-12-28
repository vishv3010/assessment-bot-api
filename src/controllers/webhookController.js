const chatService = require('../services/chatService');

// The chat platform sends one student message; we reply with the text it should send back.
const receiveChatMessage = async (req, res) => {
  const { from, text } = req.body;
  const reply = await chatService.handleMessage({ from, text });
  res.status(200).json({ success: true, data: { to: from, reply } });
};

module.exports = { receiveChatMessage };
