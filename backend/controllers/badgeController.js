const Badge = require('../models/Badge');
const User = require('../models/User');
const { ensureDefaultBadges, checkBadges } = require('../utils/badges');

// @desc    Get all badges
// @route   GET /api/badges
// @access  Private
const getAllBadges = async (req, res) => {
  try {
    const badges = await ensureDefaultBadges();
    res.json({ success: true, badges });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user badges (earned + locked with unlock timestamps)
// @route   GET /api/badges/user
// @access  Private
const getUserBadges = async (req, res) => {
  try {
    const [allBadges, user] = await Promise.all([
      ensureDefaultBadges(),
      User.findById(req.user.id).select('badges unlockedBadges updatedAt').populate('badges').lean(),
    ]);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const unlockDateMap = new Map();
    (user.unlockedBadges || []).forEach((entry) => {
      if (entry.badge) {
        unlockDateMap.set(entry.badge.toString(), entry.unlockedAt);
      }
    });

    const earnedIds = new Set((user.badges || []).map((b) => b._id.toString()));

    const earned = (user.badges || []).map((badge) => ({
      ...badge,
      earned: true,
      unlockedAt: unlockDateMap.get(badge._id.toString()) || user.updatedAt,
    }));

    const locked = allBadges
      .filter((badge) => !earnedIds.has(badge._id.toString()))
      .map((badge) => ({
        ...badge,
        earned: false,
        unlockedAt: null,
      }));

    res.json({
      success: true,
      badges: {
        earned,
        locked,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Initialize default badges
// @route   POST /api/badges/initialize
// @access  Private
const initializeBadges = async (req, res) => {
  try {
    const badges = await ensureDefaultBadges();
    res.json({ success: true, badges });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getAllBadges,
  getUserBadges,
  initializeBadges,
};
