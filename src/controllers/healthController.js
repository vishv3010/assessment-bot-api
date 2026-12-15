const getHealth = (req, res) => {
  res.status(200).json({ success: true, data: { status: 'running' } });
};

module.exports = { getHealth };