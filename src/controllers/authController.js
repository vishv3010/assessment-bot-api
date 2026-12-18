const authService = require('../services/authService');

const register = async (req, res) => {
  const user = await authService.register(req.body);
  res.status(201).json({ success: true, data: user });
};

const login = async (req, res) => {
  const result = await authService.login(req.body);
  res.status(200).json({ success: true, data: result });
};

const me = async (req, res) => {
  const user = await authService.me(req.user.id);
  res.status(200).json({ success: true, data: user });
};

module.exports = { register, login, me };