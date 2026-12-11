const Season = require('../models/Season');
const SeasonProgress = require('../models/SeasonProgress');
const User = require('../models/User');
const {
  syncUserSeasonProgress,
  claimSeasonReward,
} = require('../utils/seasonHelper');
const { formatUserPayload } = require('../utils/awardXP');
const { checkBadges } = require('../utils/badges');

// @desc    Get current 30-day Productivity Season Pass & player progress
// @route   GET /api/season/current
// @access  Private
const getCurrentSeason = async (req, res) => {
  try {
    const { season, progress } = await syncUserSeasonProgress(req.user.id);

    const tiers = season.rewards.map((r) => ({
      ...r.toObject(),
      unlocked: progress.seasonXP >= r.xpRequired,
      claimed: progress.claimedTiers.includes(r.tierLevel),
    }));

    res.json({
      success: true,
      season: {
        seasonNumber: season.seasonNumber,
        name: season.name,
        theme: season.theme,
        startDate: season.startDate,
        endDate: season.endDate,
      },
      progress: {
        seasonXP: progress.seasonXP,
        seasonLevel: progress.seasonLevel,
        claimedTiers: progress.claimedTiers,
      },
      tiers,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Claim an unlocked Season Pass cosmetic reward
// @route   POST /api/season/claim
// @access  Private
const claimReward = async (req, res) => {
  try {
    const { tierLevel } = req.body;
    const result = await claimSeasonReward(req.user.id, tierLevel);
    await checkBadges(req.user.id);
    const user = await User.findById(req.user.id).populate('badges');

    res.json({
      success: true,
      message: `Claimed ${result.reward.name}!`,
      reward: result.reward,
      progress: result.progress,
      user: formatUserPayload(user),
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
};

// @desc    Get past/completed season history
// @route   GET /api/season/history
// @access  Private
const getSeasonHistory = async (req, res) => {
  try {
    const [seasons, progresses] = await Promise.all([
      Season.find().sort({ seasonNumber: -1 }),
      SeasonProgress.find({ user: req.user.id }),
    ]);
    const progMap = new Map(progresses.map((p) => [p.seasonNumber, p]));

    const history = seasons.map((s) => {
      const p = progMap.get(s.seasonNumber);
      return {
        seasonNumber: s.seasonNumber,
        name: s.name,
        theme: s.theme,
        startDate: s.startDate,
        endDate: s.endDate,
        seasonXP: p?.seasonXP || 0,
        seasonLevel: p?.seasonLevel || 1,
        claimedCount: p?.claimedTiers?.length || 0,
        totalTiers: s.rewards.length,
      };
    });

    res.json({ success: true, history });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getCurrentSeason,
  claimReward,
  getSeasonHistory,
};
