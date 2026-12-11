const User = require('../models/User');
const XPTransaction = require('../models/XPTransaction');
const { syncUserProgression, formatUserPayload } = require('../utils/awardXP');
const { RANK_TIERS, DIFFICULTY_XP } = require('../utils/progression');

// @desc    Get player's progression, rank breakdown, and tier definitions
// @route   GET /api/progression
// @access  Private
const getProgression = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('badges');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const progression = await syncUserProgression(user);
    await user.populate('badges');

    res.json({
      success: true,
      user: formatUserPayload(user),
      levelInfo: progression.levelInfo,
      rankInfo: progression.rankInfo,
      tiers: RANK_TIERS,
      difficultyXP: DIFFICULTY_XP,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get XP earning history (paginated)
// @route   GET /api/progression/history
// @access  Private
const getXPHistory = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const [transactions, total] = await Promise.all([
      XPTransaction.find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      XPTransaction.countDocuments({ user: req.user.id }),
    ]);

    res.json({
      success: true,
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getProgression,
  getXPHistory,
};
