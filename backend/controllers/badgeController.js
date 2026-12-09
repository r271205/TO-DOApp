const Badge = require('../models/Badge');
const User = require('../models/User');

// @desc    Get all badges
// @route   GET /api/badges
// @access  Private
const getAllBadges = async (req, res) => {
  try {
    const badges = await Badge.find();
    res.json({ success: true, badges });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user badges
// @route   GET /api/badges/user
// @access  Private
const getUserBadges = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('badges');
    const allBadges = await Badge.find();

    const userBadges = user.badges.map(badge => ({
      ...badge._doc,
      earned: true,
    }));

    const lockedBadges = allBadges
      .filter(badge => !user.badges.some(b => b._id.toString() === badge._id.toString()))
      .map(badge => ({
        ...badge._doc,
        earned: false,
      }));

    res.json({
      success: true,
      badges: {
        earned: userBadges,
        locked: lockedBadges,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Initialize default badges
// @route   POST /api/badges/initialize
// @access  Private (Admin)
const initializeBadges = async (req, res) => {
  try {
    const defaultBadges = [
      {
        name: 'First Task',
        description: 'Complete your first task',
        icon: '🥉',
        category: 'completion',
        requirement: 'first_task',
        requirementValue: 1,
        rarity: 'common',
        xpReward: 10,
      },
      {
        name: 'First Week',
        description: 'Maintain a 7-day streak',
        icon: '🥈',
        category: 'streak',
        requirement: 'streak_7',
        requirementValue: 7,
        rarity: 'rare',
        xpReward: 50,
      },
      {
        name: '10 Day Streak',
        description: 'Maintain a 10-day streak',
        icon: '🥇',
        category: 'streak',
        requirement: 'streak_10',
        requirementValue: 10,
        rarity: 'rare',
        xpReward: 75,
      },
      {
        name: '30 Day Streak',
        description: 'Maintain a 30-day streak',
        icon: '🔥',
        category: 'streak',
        requirement: 'streak_30',
        requirementValue: 30,
        rarity: 'epic',
        xpReward: 200,
      },
      {
        name: '100 Tasks',
        description: 'Complete 100 tasks',
        icon: '💎',
        category: 'completion',
        requirement: 'tasks_100',
        requirementValue: 100,
        rarity: 'epic',
        xpReward: 150,
      },
      {
        name: 'Speed Runner',
        description: 'Complete 10 tasks in one day',
        icon: '⚡',
        category: 'special',
        requirement: 'speed_runner',
        requirementValue: 10,
        rarity: 'rare',
        xpReward: 100,
      },
      {
        name: 'Perfect Week',
        description: 'Complete all tasks for a week',
        icon: '🎯',
        category: 'completion',
        requirement: 'perfect_week',
        requirementValue: 7,
        rarity: 'epic',
        xpReward: 150,
      },
      {
        name: 'Monthly Champion',
        description: 'Complete 100 tasks in a month',
        icon: '📅',
        category: 'completion',
        requirement: 'monthly_champion',
        requirementValue: 100,
        rarity: 'legendary',
        xpReward: 300,
      },
      {
        name: 'Productivity Master',
        description: 'Reach level 10',
        icon: '🚀',
        category: 'completion',
        requirement: 'level_10',
        requirementValue: 10,
        rarity: 'legendary',
        xpReward: 500,
      },
      {
        name: 'Legend',
        description: 'Reach level 25',
        icon: '👑',
        category: 'completion',
        requirement: 'level_25',
        requirementValue: 25,
        rarity: 'legendary',
        xpReward: 1000,
      },
      {
        name: 'Consistency King',
        description: 'Maintain a 100-day streak',
        icon: '🌟',
        category: 'streak',
        requirement: 'streak_100',
        requirementValue: 100,
        rarity: 'legendary',
        xpReward: 500,
      },
      {
        name: 'Study Hero',
        description: 'Complete 50 study tasks',
        icon: '📚',
        category: 'category',
        requirement: 'category_study',
        requirementValue: 50,
        rarity: 'rare',
        xpReward: 100,
      },
      {
        name: 'Coding Warrior',
        description: 'Complete 50 coding tasks',
        icon: '💻',
        category: 'category',
        requirement: 'category_coding',
        requirementValue: 50,
        rarity: 'rare',
        xpReward: 100,
      },
      {
        name: 'Fitness Freak',
        description: 'Complete 50 workout tasks',
        icon: '🏋',
        category: 'category',
        requirement: 'category_workout',
        requirementValue: 50,
        rarity: 'rare',
        xpReward: 100,
      },
      {
        name: 'Weekend Winner',
        description: 'Complete tasks on 10 weekends',
        icon: '🎉',
        category: 'special',
        requirement: 'weekend_winner',
        requirementValue: 10,
        rarity: 'rare',
        xpReward: 75,
      },
      {
        name: 'Night Owl',
        description: 'Complete 20 tasks after 10 PM',
        icon: '🏅',
        category: 'special',
        requirement: 'night_owl',
        requirementValue: 20,
        rarity: 'rare',
        xpReward: 75,
      },
      {
        name: 'Early Bird',
        description: 'Complete 20 tasks before 8 AM',
        icon: '☀',
        category: 'special',
        requirement: 'early_bird',
        requirementValue: 20,
        rarity: 'rare',
        xpReward: 75,
      },
      {
        name: 'One Year Streak',
        description: 'Maintain a 365-day streak',
        icon: '🏆',
        category: 'streak',
        requirement: 'streak_365',
        requirementValue: 365,
        rarity: 'legendary',
        xpReward: 2000,
      },
    ];

    const existingBadges = await Badge.find({}, 'name');
    const existingNames = new Set(existingBadges.map(b => b.name));
    const missingBadges = defaultBadges.filter(b => !existingNames.has(b.name));

    if (missingBadges.length > 0) {
      await Badge.insertMany(missingBadges);
    }

    const badges = await Badge.find();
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
