const Badge = require('../models/Badge');
const User = require('../models/User');
const Task = require('../models/Task');
const FocusSession = require('../models/FocusSession');
const BossBattle = require('../models/BossBattle');
const Battle = require('../models/Battle');
const SeasonProgress = require('../models/SeasonProgress');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const { grantXP } = require('./awardXP');

const DEFAULT_BADGES = [
  { name: 'First Mission', description: 'Complete your first mission', icon: '🚀', category: 'productivity', requirement: 'first_task', requirementValue: 1, rarity: 'common', xpReward: 15 },
  { name: 'First Boss Defeated', description: 'Defeat your first Daily Boss Battle', icon: '👹', category: 'productivity', requirement: 'first_boss', requirementValue: 1, rarity: 'rare', xpReward: 50 },
  { name: '3-Day Warrior', description: 'Maintain a 3-day productivity streak', icon: '🔥', category: 'consistency', requirement: 'streak_3', requirementValue: 3, rarity: 'common', xpReward: 25 },
  { name: '7-Day Warrior', description: 'Maintain a 7-day productivity streak', icon: '⚡', category: 'consistency', requirement: 'streak_7', requirementValue: 7, rarity: 'rare', xpReward: 50 },
  { name: '10-Day Streak', description: 'Maintain a 10-day productivity streak', icon: '🥇', category: 'consistency', requirement: 'streak_10', requirementValue: 10, rarity: 'rare', xpReward: 75 },
  { name: '30-Day Streak', description: 'Maintain a 30-day productivity streak', icon: '💎', category: 'consistency', requirement: 'streak_30', requirementValue: 30, rarity: 'epic', xpReward: 200 },
  { name: '100-Day Legend', description: 'Maintain a 100-day productivity streak', icon: '🌟', category: 'consistency', requirement: 'streak_100', requirementValue: 100, rarity: 'mythic', xpReward: 500 },
  { name: 'Task Hunter', description: 'Complete 50 missions', icon: '🎯', category: 'productivity', requirement: 'tasks_50', requirementValue: 50, rarity: 'rare', xpReward: 100 },
  { name: '100 Tasks Completed', description: 'Complete 100 missions', icon: '⚔️', category: 'productivity', requirement: 'tasks_100', requirementValue: 100, rarity: 'epic', xpReward: 200 },
  { name: '500 Tasks Completed', description: 'Complete 500 missions', icon: '🐉', category: 'productivity', requirement: 'tasks_500', requirementValue: 500, rarity: 'mythic', xpReward: 750 },
  { name: 'Mission Impossible', description: 'Complete 10 Hard or Epic missions', icon: '💣', category: 'productivity', requirement: 'hard_10', requirementValue: 10, rarity: 'epic', xpReward: 150 },
  { name: 'Perfect Day', description: 'Complete all scheduled missions in a day (min 3)', icon: '✨', category: 'consistency', requirement: 'perfect_day', requirementValue: 3, rarity: 'rare', xpReward: 50 },
  { name: 'Perfect Week', description: 'Maintain a 7-day streak and complete weekly missions', icon: '🏆', category: 'consistency', requirement: 'perfect_week', requirementValue: 7, rarity: 'epic', xpReward: 150 },
  { name: 'Perfect Month', description: 'Complete missions on at least 25 days in a month', icon: '📅', category: 'consistency', requirement: 'perfect_month', requirementValue: 25, rarity: 'legendary', xpReward: 400 },
  { name: 'Coding Warrior', description: 'Complete 20 Coding missions', icon: '💻', category: 'coding', requirement: 'category_coding', requirementValue: 20, rarity: 'epic', xpReward: 120 },
  { name: 'Fitness Champion', description: 'Complete 20 Fitness or Health missions', icon: '🏋️', category: 'fitness', requirement: 'category_workout', requirementValue: 20, rarity: 'epic', xpReward: 120 },
  { name: 'Scholar Supreme', description: 'Complete 20 Study or Learning missions', icon: '🧠', category: 'learning', requirement: 'category_study', requirementValue: 20, rarity: 'epic', xpReward: 120 },
  { name: 'Book Lore Master', description: 'Complete 20 Reading missions', icon: '📚', category: 'reading', requirement: 'category_reading', requirementValue: 20, rarity: 'rare', xpReward: 100 },
  { name: 'Focus Master', description: 'Complete 10 Focus Mode sessions', icon: '⏱️', category: 'productivity', requirement: 'focus_master', requirementValue: 10, rarity: 'epic', xpReward: 150 },
  { name: 'Battle Winner', description: 'Win a 1v1 Productivity Battle', icon: '🥊', category: 'social', requirement: 'battle_winner', requirementValue: 1, rarity: 'epic', xpReward: 150 },
  { name: 'Season Champion', description: 'Reach Tier 20 in any 30-day Season Pass', icon: '🏅', category: 'seasonal', requirement: 'season_champion', requirementValue: 20, rarity: 'legendary', xpReward: 350 },
  { name: 'Early Bird', description: 'Complete 20 missions before 8 AM', icon: '☀️', category: 'consistency', requirement: 'early_bird', requirementValue: 20, rarity: 'rare', xpReward: 75 },
  { name: 'Night Owl', description: 'Complete 20 missions after 10 PM', icon: '🦉', category: 'consistency', requirement: 'night_owl', requirementValue: 20, rarity: 'rare', xpReward: 75 },
  { name: 'Speed Runner', description: 'Complete 10 missions in a single day', icon: '💨', category: 'productivity', requirement: 'speed_runner', requirementValue: 10, rarity: 'rare', xpReward: 100 },
  { name: 'Legendary Player', description: 'Reach Legend rank or Player Level 25', icon: '👑', category: 'special', requirement: 'legendary_player', requirementValue: 25, rarity: 'mythic', xpReward: 1000 },
];

let cachedBadgesReady = false;

const ensureDefaultBadges = async () => {
  if (cachedBadgesReady) {
    return Badge.find({}).lean();
  }
  const existing = await Badge.find({}).select('requirement name').lean();
  const existingReqs = new Set(existing.map((b) => b.requirement));
  const existingNames = new Set(existing.map((b) => b.name));

  const missing = DEFAULT_BADGES.filter(
    (b) => !existingReqs.has(b.requirement) && !existingNames.has(b.name)
  );

  if (missing.length > 0) {
    try {
      await Badge.insertMany(missing, { ordered: false });
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }

  cachedBadgesReady = true;
  return Badge.find({}).lean();
};

const checkBadges = async (userId) => {
  const [allBadges, user, allUserTasks, focusSessions, bossWins, battleWins, maxSeason] = await Promise.all([
    ensureDefaultBadges(),
    User.findById(userId).select('badges unlockedBadges currentStreak longestStreak currentLevel rank').lean(),
    Task.find({ user: userId }).select('status difficulty priority category selectedDate completedAt').lean(),
    FocusSession.countDocuments({ user: userId, mode: { $in: ['pomodoro', 'custom'] } }),
    BossBattle.countDocuments({ user: userId, status: 'defeated' }),
    Battle.countDocuments({ winner: userId, status: 'completed' }),
    SeasonProgress.findOne({ user: userId }).sort({ seasonLevel: -1 }).select('seasonLevel').lean(),
  ]);
  if (!user) return [];

  const completedTasks = allUserTasks.filter((t) => t.status === 'completed');
  const earnedIds = new Set((user.badges || []).map((id) => id.toString()));
  const unlockedIds = new Set(
    (user.unlockedBadges || []).map((entry) => entry.badge?.toString()).filter(Boolean)
  );

  const todayStr = new Date().toISOString().split('T')[0];
  const todayTasks = allUserTasks.filter(
    (t) => t.selectedDate && t.selectedDate.toISOString().split('T')[0] === todayStr
  );
  const completionsPerDay = {};
  const activeDaysInCurrentMonth = new Set();
  const nowMonthPrefix = todayStr.slice(0, 7);

  completedTasks.forEach((task) => {
    const dt = task.completedAt || task.selectedDate;
    if (!dt) return;
    const key = new Date(dt).toISOString().split('T')[0];
    completionsPerDay[key] = (completionsPerDay[key] || 0) + 1;
    if (key.startsWith(nowMonthPrefix)) activeDaysInCurrentMonth.add(key);
  });

  const maxInOneDay = Math.max(0, ...Object.values(completionsPerDay));
  const bestStreak = Math.max(user.currentStreak || 0, user.longestStreak || 0);
  const hardOrEpicCount = completedTasks.filter(
    (t) => t.difficulty === 'hard' || t.difficulty === 'epic' || t.priority === 'high' || t.priority === 'urgent'
  ).length;
  const codingCount = completedTasks.filter((t) => t.category === 'coding').length;
  const fitnessCount = completedTasks.filter((t) => ['fitness', 'health', 'workout'].includes(t.category)).length;
  const studyCount = completedTasks.filter((t) => ['study', 'learning'].includes(t.category)).length;
  const readingCount = completedTasks.filter((t) => t.category === 'reading').length;
  const earlyBirdCount = completedTasks.filter((t) => t.completedAt && new Date(t.completedAt).getHours() < 8).length;
  const nightOwlCount = completedTasks.filter((t) => t.completedAt && new Date(t.completedAt).getHours() >= 22).length;
  const isPerfectDay = todayTasks.length >= 3 && todayTasks.every((t) => t.status === 'completed');

  const getProgressForReq = (reqKey) => {
    switch (reqKey) {
      case 'first_task': return completedTasks.length;
      case 'first_boss': return bossWins;
      case 'streak_3':
      case 'streak_7':
      case 'streak_10':
      case 'streak_30':
      case 'streak_100':
      case 'perfect_week':
        return bestStreak;
      case 'tasks_50':
      case 'tasks_100':
      case 'tasks_500':
        return completedTasks.length;
      case 'hard_10': return hardOrEpicCount;
      case 'perfect_day': return isPerfectDay ? 3 : todayTasks.filter((t) => t.status === 'completed').length;
      case 'perfect_month': return activeDaysInCurrentMonth.size;
      case 'category_coding': return codingCount;
      case 'category_workout': return fitnessCount;
      case 'category_study': return studyCount;
      case 'category_reading': return readingCount;
      case 'focus_master': return focusSessions;
      case 'battle_winner': return battleWins;
      case 'season_champion': return maxSeason?.seasonLevel || 0;
      case 'early_bird': return earlyBirdCount;
      case 'night_owl': return nightOwlCount;
      case 'speed_runner': return maxInOneDay;
      case 'legendary_player': return user.rank === 'Legend' ? 25 : (user.currentLevel || 1);
      default: return 0;
    }
  };

  const newlyUnlocked = [];

  for (const badge of allBadges) {
    const idStr = badge._id.toString();
    if (earnedIds.has(idStr) || unlockedIds.has(idStr)) continue;

    const currentProgress = getProgressForReq(badge.requirement);
    if (currentProgress >= badge.requirementValue) {
      await User.findByIdAndUpdate(userId, {
        $addToSet: { badges: badge._id },
        $push: { unlockedBadges: { badge: badge._id, unlockedAt: new Date() } },
      });

      if (badge.xpReward > 0) {
        await grantXP({
          userId,
          amount: badge.xpReward,
          sourceType: 'badge',
          sourceId: idStr,
          description: `Achievement unlocked: ${badge.name}`,
          metadata: { badgeId: badge._id, rarity: badge.rarity },
        });
      }

      // Unlock bonus armory items on milestone badges
      const armoryUnlock = [];
      if (badge.requirement === 'focus_master') armoryUnlock.push('title_focus_master', 'acc_visor');
      if (badge.requirement === 'first_boss') armoryUnlock.push('acc_spark');
      if (badge.requirement === 'tasks_100') armoryUnlock.push('title_productivity_beast');
      if (badge.requirement === 'legendary_player') armoryUnlock.push('title_legendary_player', 'frame_mythic_prism');
      if (armoryUnlock.length > 0) {
        await User.findByIdAndUpdate(userId, {
          $addToSet: { 'armory.unlockedItems': { $each: armoryUnlock } },
        });
      }

      await Activity.create({
        user: userId,
        type: 'badge_earned',
        description: `Unlocked the ${badge.name} achievement!`,
        metadata: { badgeId: badge._id, badgeName: badge.name, rarity: badge.rarity },
      });

      await Notification.create({
        user: userId,
        type: 'achievement',
        title: 'Achievement Unlocked!',
        message: `You unlocked "${badge.name}" (${badge.rarity}) and earned +${badge.xpReward} XP!`,
      });

      newlyUnlocked.push(badge);
    }
  }

  return newlyUnlocked;
};

module.exports = {
  DEFAULT_BADGES,
  ensureDefaultBadges,
  checkBadges,
};
