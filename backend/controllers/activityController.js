const Activity = require('../models/Activity');

// @desc    Get user activities
// @route   GET /api/activities
// @access  Private
const getActivities = async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const activities = await Activity.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(Math.min(50, Math.max(1, parseInt(limit, 10) || 20)))
      .lean();

    res.json({ success: true, activities });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getActivities,
};
