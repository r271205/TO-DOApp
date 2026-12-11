const User = require('../models/User');
const Task = require('../models/Task');
const XPTransaction = require('../models/XPTransaction');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const {
  computeLevelFromTotalXP,
  calculatePlayerRating,
  getRankInfo,
} = require('./progression');

/**
 * Ensure user has a unique username (backfills legacy users cleanly).
 */
const ensureUsername = async (user) => {
  if (user.username) return user.username;
  const base = (user.email ? user.email.split('@')[0] : user.name || 'player')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 16) || 'player';

  let candidate = base;
  let suffix = 1;
  while (await User.exists({ username: candidate, _id: { $ne: user._id } })) {
    candidate = `${base}${suffix}`;
    suffix += 1;
  }
  user.username = candidate;
  return candidate;
};

/**
 * Sync derived progression fields (level, currentXP, rating, rank, tasksCompletedCount) onto user doc.
 */
const syncUserProgression = async (user, { notifyLevelUp = false, notifyRankUp = false } = {}) => {
  await ensureUsername(user);

  const prevLevel = user.currentLevel || 1;
  const prevRank = user.rank || 'Bronze';

  const effectiveTotalXP = Math.max(user.totalXP || 0, user.currentXP || 0);
  const levelInfo = computeLevelFromTotalXP(effectiveTotalXP);

  user.totalXP = levelInfo.totalXP;
  user.currentLevel = levelInfo.level;
  user.currentXP = levelInfo.currentXP;

  const completedCount = await Task.countDocuments({ user: user._id, status: 'completed' });
  user.tasksCompletedCount = completedCount;

  const rating = calculatePlayerRating({
    totalXP: user.totalXP,
    completedTasks: completedCount,
    currentStreak: user.currentStreak || 0,
    longestStreak: user.longestStreak || 0,
    productivityScore: user.productivityScore || 0,
  });

  const rankInfo = getRankInfo(rating);
  user.rating = rating;
  user.rank = rankInfo.currentRank.name;

  await user.save();

  const leveledUp = user.currentLevel > prevLevel;
  const rankedUp = user.rank !== prevRank && rankInfo.tiers.findIndex(t => t.name === user.rank) > rankInfo.tiers.findIndex(t => t.name === prevRank);

  if (notifyLevelUp && leveledUp) {
    await Activity.create({
      user: user._id,
      type: 'level_up',
      description: `Reached Level ${user.currentLevel}!`,
      metadata: { level: user.currentLevel, previousLevel: prevLevel },
    });
    await Notification.create({
      user: user._id,
      type: 'achievement',
      title: `Level ${user.currentLevel} Reached!`,
      message: `You leveled up from Level ${prevLevel} to Level ${user.currentLevel}!`,
    });
  }

  if (notifyRankUp && rankedUp) {
    await Activity.create({
      user: user._id,
      type: 'rank_up',
      description: `Promoted to ${user.rank} rank!`,
      metadata: { rank: user.rank, previousRank: prevRank, rating },
    });
    await Notification.create({
      user: user._id,
      type: 'achievement',
      title: `Rank Up: ${user.rank}!`,
      message: `You promoted to ${user.rank} (${rankInfo.currentRank.icon})!`,
    });
  }

  return {
    levelInfo,
    rankInfo,
    leveledUp,
    rankedUp,
    prevLevel,
    prevRank,
  };
};

/**
 * Award XP atomically via XPTransaction unique guard when sourceId is provided.
 * Returns { awarded, amount, duplicate, user, progression }.
 */
const grantXP = async ({
  userId,
  amount,
  sourceType,
  sourceId = null,
  description,
  metadata = {},
}) => {
  const xpAmount = Math.max(0, Math.round(Number(amount) || 0));
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  if (xpAmount === 0) {
    const progression = await syncUserProgression(user);
    return { awarded: false, amount: 0, duplicate: false, user, progression };
  }

  if (sourceId) {
    const existing = await XPTransaction.findOne({
      user: userId,
      sourceType,
      sourceId: String(sourceId),
    });
    if (existing) {
      const progression = await syncUserProgression(user);
      return { awarded: false, amount: 0, duplicate: true, user, progression };
    }
  }

  // Atomic increment on user totalXP
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $inc: { totalXP: xpAmount } },
    { new: true }
  );

  const progression = await syncUserProgression(updatedUser, {
    notifyLevelUp: true,
    notifyRankUp: true,
  });

  try {
    await XPTransaction.create({
      user: userId,
      amount: xpAmount,
      sourceType,
      sourceId: sourceId ? String(sourceId) : null,
      description,
      balanceAfter: updatedUser.totalXP,
      levelAfter: updatedUser.currentLevel,
      metadata,
    });
  } catch (err) {
    // Handle race condition if duplicate sourceId hit simultaneously
    if (err.code === 11000) {
      await User.findByIdAndUpdate(userId, { $inc: { totalXP: -xpAmount } });
      const refreshed = await User.findById(userId);
      const safeProg = await syncUserProgression(refreshed);
      return { awarded: false, amount: 0, duplicate: true, user: refreshed, progression: safeProg };
    }
    throw err;
  }

  return {
    awarded: true,
    amount: xpAmount,
    duplicate: false,
    user: updatedUser,
    progression,
  };
};

/**
 * Format user object consistently for frontend consumption.
 */
const formatUserPayload = (user) => {
  const effectiveTotalXP = Math.max(user.totalXP || 0, user.currentXP || 0);
  const levelInfo = computeLevelFromTotalXP(effectiveTotalXP);
  const rating = user.rating ?? calculatePlayerRating({
    totalXP: effectiveTotalXP,
    completedTasks: user.tasksCompletedCount || 0,
    currentStreak: user.currentStreak || 0,
    longestStreak: user.longestStreak || 0,
    productivityScore: user.productivityScore || 0,
  });
  const rankInfo = getRankInfo(rating);

  return {
    id: user._id,
    _id: user._id,
    name: user.name,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    bio: user.bio,
    currentLevel: levelInfo.level,
    currentXP: levelInfo.currentXP,
    xpForNextLevel: levelInfo.xpForNextLevel,
    xpProgressPercent: levelInfo.progressPercent,
    totalXP: levelInfo.totalXP,
    currentStreak: user.currentStreak || 0,
    longestStreak: user.longestStreak || 0,
    productivityScore: user.productivityScore || 0,
    tasksCompletedCount: user.tasksCompletedCount || 0,
    focusMinutesTotal: user.focusMinutesTotal || 0,
    focusSessionsCount: user.focusSessionsCount || 0,
    rank: rankInfo.currentRank.name,
    rating,
    rankInfo,
    badges: user.badges || [],
    unlockedBadges: user.unlockedBadges || [],
    armory: user.armory || {
      equippedFrame: 'frame_default',
      equippedBackground: 'bg_obsidian',
      equippedAccessory: 'acc_none',
      equippedTitle: 'title_beginner',
      equippedTheme: 'theme_neon_purple',
      unlockedItems: ['frame_default', 'bg_obsidian', 'acc_none', 'title_beginner', 'theme_neon_purple'],
    },
    settings: user.settings,
    joinedDate: user.joinedDate,
  };
};

module.exports = {
  ensureUsername,
  syncUserProgression,
  grantXP,
  formatUserPayload,
};
