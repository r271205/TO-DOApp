const User = require('../models/User');
const Task = require('../models/Task');
const XPTransaction = require('../models/XPTransaction');
const Friendship = require('../models/Friendship');
const LeaderboardSnapshot = require('../models/LeaderboardSnapshot');
const { computeLevelFromTotalXP, calculatePlayerRating, getRankInfo } = require('../utils/progression');

const getPeriodBounds = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  const dayOfWeek = (now.getDay() + 6) % 7;
  const weekStart = new Date(y, m, d - dayOfWeek, 0, 0, 0, 0);
  const nextWeekStart = new Date(weekStart);
  nextWeekStart.setDate(weekStart.getDate() + 7);
  const weekKey = `W-${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, '0')}-${String(weekStart.getDate()).padStart(2, '0')}`;

  const prevWeekStart = new Date(weekStart);
  prevWeekStart.setDate(weekStart.getDate() - 7);
  const prevWeekKey = `W-${prevWeekStart.getFullYear()}-${String(prevWeekStart.getMonth() + 1).padStart(2, '0')}-${String(prevWeekStart.getDate()).padStart(2, '0')}`;

  const monthStart = new Date(y, m, 1, 0, 0, 0, 0);
  const nextMonthStart = new Date(y, m + 1, 1, 0, 0, 0, 0);
  const monthKey = `M-${y}-${String(m + 1).padStart(2, '0')}`;

  const prevMonthDate = new Date(y, m - 1, 1);
  const prevMonthKey = `M-${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;

  return {
    weekly: { key: weekKey, prevKey: prevWeekKey, start: weekStart, nextResetAt: nextWeekStart },
    monthly: { key: monthKey, prevKey: prevMonthKey, start: monthStart, nextResetAt: nextMonthStart },
  };
};

const computeLeaderboardData = async ({ category = 'global', currentUserId }) => {
  const bounds = getPeriodBounds();

  let allowedIds = null;
  if (category === 'friends') {
    const friendships = await Friendship.find({
      status: 'accepted',
      $or: [{ requester: currentUserId }, { recipient: currentUserId }],
    });
    const friendIds = friendships.map((f) =>
      f.requester.toString() === currentUserId.toString() ? f.recipient : f.requester
    );
    allowedIds = [currentUserId, ...friendIds];
  }

  const userQuery = allowedIds
    ? { _id: { $in: allowedIds } }
    : {
        $or: [
          { _id: currentUserId },
          { 'settings.privacy.showOnLeaderboard': { $ne: false } },
        ],
      };

  const users = await User.find(userQuery)
    .select('name username avatar currentLevel currentXP totalXP currentStreak longestStreak productivityScore tasksCompletedCount rating rank')
    .lean();

  const userIds = users.map((u) => u._id);

  // Aggregate completed tasks counts per user (all-time, weekly, monthly)
  const [taskAggAll, taskAggWeekly, taskAggMonthly, xpAggWeekly, xpAggMonthly] = await Promise.all([
    Task.aggregate([
      { $match: { user: { $in: userIds }, status: 'completed' } },
      { $group: { _id: '$user', count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: { user: { $in: userIds }, status: 'completed', completedAt: { $gte: bounds.weekly.start } } },
      { $group: { _id: '$user', count: { $sum: 1 }, xp: { $sum: '$xpEarned' } } },
    ]),
    Task.aggregate([
      { $match: { user: { $in: userIds }, status: 'completed', completedAt: { $gte: bounds.monthly.start } } },
      { $group: { _id: '$user', count: { $sum: 1 }, xp: { $sum: '$xpEarned' } } },
    ]),
    XPTransaction.aggregate([
      { $match: { user: { $in: userIds }, createdAt: { $gte: bounds.weekly.start } } },
      { $group: { _id: '$user', xp: { $sum: '$amount' } } },
    ]),
    XPTransaction.aggregate([
      { $match: { user: { $in: userIds }, createdAt: { $gte: bounds.monthly.start } } },
      { $group: { _id: '$user', xp: { $sum: '$amount' } } },
    ]),
  ]);

  const toMap = (arr, field = 'count') => {
    const map = new Map();
    arr.forEach((item) => map.set(item._id.toString(), item[field] || 0));
    return map;
  };

  const allTasksMap = toMap(taskAggAll, 'count');
  const weeklyTasksMap = toMap(taskAggWeekly, 'count');
  const monthlyTasksMap = toMap(taskAggMonthly, 'count');
  const weeklyTaskXPMap = toMap(taskAggWeekly, 'xp');
  const monthlyTaskXPMap = toMap(taskAggMonthly, 'xp');
  const weeklyTxXPMap = toMap(xpAggWeekly, 'xp');
  const monthlyTxXPMap = toMap(xpAggMonthly, 'xp');

  // Previous period snapshots for rank movement indicators
  const snapshotPeriodType = category === 'monthly' ? 'monthly' : 'weekly';
  const prevSnapshotKey = category === 'monthly' ? bounds.monthly.prevKey : bounds.weekly.prevKey;
  const prevSnapshots = await LeaderboardSnapshot.find({
    periodType: snapshotPeriodType,
    periodKey: prevSnapshotKey,
  })
    .select('user rankPosition')
    .lean();
  const prevRankMap = new Map();
  prevSnapshots.forEach((s) => prevRankMap.set(s.user.toString(), s.rankPosition));

  const players = users.map((u) => {
    const idStr = u._id.toString();
    const totalXP = Math.max(u.totalXP || 0, u.currentXP || 0);
    const levelInfo = computeLevelFromTotalXP(totalXP);
    const completedAllTime = Math.max(u.tasksCompletedCount || 0, allTasksMap.get(idStr) || 0);
    const weeklyXP = Math.max(weeklyTxXPMap.get(idStr) || 0, weeklyTaskXPMap.get(idStr) || 0);
    const monthlyXP = Math.max(monthlyTxXPMap.get(idStr) || 0, monthlyTaskXPMap.get(idStr) || 0);
    const weeklyTasks = weeklyTasksMap.get(idStr) || 0;
    const monthlyTasks = monthlyTasksMap.get(idStr) || 0;

    const rating = calculatePlayerRating({
      totalXP,
      completedTasks: completedAllTime,
      currentStreak: u.currentStreak || 0,
      longestStreak: u.longestStreak || 0,
      productivityScore: u.productivityScore || 0,
    });
    const rankInfo = getRankInfo(rating);

    return {
      userId: idStr,
      name: u.name,
      username: u.username || u.name?.toLowerCase().replace(/\s+/g, '') || 'player',
      avatar: u.avatar || '',
      level: levelInfo.level,
      rank: rankInfo.currentRank.name,
      rankIcon: rankInfo.currentRank.icon,
      rankColor: rankInfo.currentRank.color,
      rating,
      totalXP,
      weeklyXP,
      monthlyXP,
      tasksCompleted:
        category === 'weekly'
          ? weeklyTasks
          : category === 'monthly'
          ? monthlyTasks
          : completedAllTime,
      allTimeTasks: completedAllTime,
      currentStreak: u.currentStreak || 0,
      longestStreak: u.longestStreak || 0,
      productivityScore: u.productivityScore || 0,
      isCurrentUser: idStr === currentUserId.toString(),
    };
  });

  // Sort according to category
  players.sort((a, b) => {
    switch (category) {
      case 'weekly':
        if (b.weeklyXP !== a.weeklyXP) return b.weeklyXP - a.weeklyXP;
        if (b.tasksCompleted !== a.tasksCompleted) return b.tasksCompleted - a.tasksCompleted;
        return b.rating - a.rating;
      case 'monthly':
        if (b.monthlyXP !== a.monthlyXP) return b.monthlyXP - a.monthlyXP;
        if (b.tasksCompleted !== a.tasksCompleted) return b.tasksCompleted - a.tasksCompleted;
        return b.rating - a.rating;
      case 'consistent':
        if (b.currentStreak !== a.currentStreak) return b.currentStreak - a.currentStreak;
        if (b.longestStreak !== a.longestStreak) return b.longestStreak - a.longestStreak;
        return b.productivityScore - a.productivityScore;
      case 'xp':
        if (b.totalXP !== a.totalXP) return b.totalXP - a.totalXP;
        return b.level - a.level;
      case 'friends':
      case 'all-time':
      case 'global':
      default:
        if (b.rating !== a.rating) return b.rating - a.rating;
        if (b.totalXP !== a.totalXP) return b.totalXP - a.totalXP;
        return b.allTimeTasks - a.allTimeTasks;
    }
  });

  const rankedPlayers = players.map((p, idx) => {
    const position = idx + 1;
    const prevPos = prevRankMap.get(p.userId);
    const rankChange = prevPos ? prevPos - position : null;
    return {
      ...p,
      position,
      rankChange,
    };
  });

  // Save/update current period snapshot asynchronously for weekly/monthly movement tracking
  if (category === 'weekly' || category === 'monthly') {
    const snapPeriodKey = category === 'monthly' ? bounds.monthly.key : bounds.weekly.key;
    const ops = rankedPlayers.slice(0, 100).map((p) => ({
      updateOne: {
        filter: { periodType: category, periodKey: snapPeriodKey, user: p.userId },
        update: {
          $set: {
            rankPosition: p.position,
            rating: p.rating,
            totalXP: category === 'monthly' ? p.monthlyXP : p.weeklyXP,
            tasksCompleted: p.tasksCompleted,
          },
        },
        upsert: true,
      },
    }));
    if (ops.length > 0) {
      LeaderboardSnapshot.bulkWrite(ops).catch(() => {});
    }
  }

  return { rankedPlayers, bounds };
};

// @desc    Get leaderboard by category with search & pagination
// @route   GET /api/leaderboard
// @access  Private
const getLeaderboard = async (req, res) => {
  try {
    const validCategories = ['global', 'friends', 'weekly', 'monthly', 'all-time', 'consistent', 'xp'];
    const category = validCategories.includes(req.query.category) ? req.query.category : 'global';
    const search = (req.query.search || '').trim().toLowerCase();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));

    const { rankedPlayers, bounds } = await computeLeaderboardData({
      category,
      currentUserId: req.user.id,
    });

    const currentUserEntry = rankedPlayers.find((p) => p.isCurrentUser) || null;

    const filtered = search
      ? rankedPlayers.filter(
          (p) =>
            p.name.toLowerCase().includes(search) ||
            p.username.toLowerCase().includes(search)
        )
      : rankedPlayers;

    const total = filtered.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, pages);
    const start = (safePage - 1) * limit;
    const entries = filtered.slice(start, start + limit);

    res.json({
      success: true,
      category,
      podium: rankedPlayers.slice(0, 3),
      entries,
      currentUserEntry,
      pagination: {
        page: safePage,
        limit,
        total,
        pages,
      },
      resetInfo: {
        weeklyResetAt: bounds.weekly.nextResetAt,
        monthlyResetAt: bounds.monthly.nextResetAt,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getLeaderboard,
  computeLeaderboardData,
};
