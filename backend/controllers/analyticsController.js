const Task = require('../models/Task');
const User = require('../models/User');
const XPTransaction = require('../models/XPTransaction');
const FocusSession = require('../models/FocusSession');
const { computeLevelFromTotalXP, calculatePlayerRating, getRankInfo } = require('../utils/progression');

// @desc    Get daily analytics
// @route   GET /api/analytics/daily
// @access  Private
const getDailyAnalytics = async (req, res) => {
  try {
    const { date } = req.query;
    let targetDate;
    if (date) {
      targetDate = new Date(date);
    } else {
      const now = new Date();
      targetDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    }
    const nextDay = new Date(targetDate);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    const tasks = await Task.find({
      user: req.user.id,
      selectedDate: { $gte: targetDate, $lt: nextDay },
    })
      .select('status xpEarned')
      .lean();

    const completed = tasks.filter(t => t.status === 'completed').length;
    const pending = tasks.filter(t => t.status === 'pending').length;
    const total = tasks.length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const xpEarned = tasks.reduce((sum, t) => sum + (t.xpEarned || 0), 0);

    res.json({
      success: true,
      analytics: {
        date: targetDate,
        total,
        completed,
        pending,
        completionRate,
        xpEarned,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get weekly analytics
// @route   GET /api/analytics/weekly
// @access  Private
const weeklyAnalytics = async (req, res) => {
  try {
    const { weekStart } = req.query;
    let startDate;
    if (weekStart) {
      startDate = new Date(weekStart);
    } else {
      const now = new Date();
      startDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - 6));
    }
    const endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + 7);

    const tasks = await Task.find({
      user: req.user.id,
      selectedDate: { $gte: startDate, $lt: endDate },
    })
      .select('selectedDate status priority xpEarned')
      .lean();

    // Group by day
    const dailyData = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(startDate);
      day.setUTCDate(day.getUTCDate() + i);
      const nextDay = new Date(day);
      nextDay.setUTCDate(nextDay.getUTCDate() + 1);

      const dayTasks = tasks.filter(t =>
        t.selectedDate >= day && t.selectedDate < nextDay
      );

      dailyData.push({
        date: day.toISOString().split('T')[0],
        total: dayTasks.length,
        completed: dayTasks.filter(t => t.status === 'completed').length,
        pending: dayTasks.filter(t => t.status === 'pending').length,
        xpEarned: dayTasks.reduce((sum, t) => sum + (t.xpEarned || 0), 0),
      });
    }

    const totalCompleted = dailyData.reduce((sum, d) => sum + d.completed, 0);
    const totalPending = dailyData.reduce((sum, d) => sum + d.pending, 0);
    const totalTasks = dailyData.reduce((sum, d) => sum + d.total, 0);
    const avgCompletion = totalTasks > 0 ? Math.round((totalCompleted / totalTasks) * 100) : 0;

    const priorityDistribution = { low: 0, medium: 0, high: 0, urgent: 0 };
    tasks.forEach(task => {
      priorityDistribution[task.priority] = (priorityDistribution[task.priority] || 0) + 1;
    });

    res.json({
      success: true,
      analytics: {
        dailyData,
        totalCompleted,
        totalTasks,
        avgCompletion,
        total: totalTasks,
        completed: totalCompleted,
        pending: totalPending,
        completionRate: avgCompletion,
        priorityDistribution,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get monthly analytics
// @route   GET /api/analytics/monthly
// @access  Private
const getMonthlyAnalytics = async (req, res) => {
  try {
    const { month, year } = req.query;
    const targetMonth = month !== undefined ? parseInt(month, 10) : new Date().getMonth();
    const targetYear = year !== undefined ? parseInt(year, 10) : new Date().getFullYear();
    const startDate = new Date(Date.UTC(targetYear, targetMonth, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(targetYear, targetMonth + 1, 0, 23, 59, 59, 999));

    const tasks = await Task.find({
      user: req.user.id,
      selectedDate: { $gte: startDate, $lte: endDate },
    })
      .select('category priority status xpEarned')
      .lean();

    // Category distribution
    const categoryDistribution = {};
    tasks.forEach(task => {
      if (!categoryDistribution[task.category]) {
        categoryDistribution[task.category] = { total: 0, completed: 0 };
      }
      categoryDistribution[task.category].total += 1;
      if (task.status === 'completed') {
        categoryDistribution[task.category].completed += 1;
      }
    });

    // Priority distribution
    const priorityDistribution = { low: 0, medium: 0, high: 0, urgent: 0 };
    tasks.forEach(task => {
      priorityDistribution[task.priority] += 1;
    });

    const completed = tasks.filter(t => t.status === 'completed').length;
    const pending = tasks.filter(t => t.status === 'pending').length;
    const completionRate = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;
    const xpEarned = tasks.reduce((sum, t) => sum + (t.xpEarned || 0), 0);

    res.json({
      success: true,
      analytics: {
        month: targetMonth,
        year: targetYear,
        total: tasks.length,
        completed,
        pending,
        completionRate,
        xpEarned,
        categoryDistribution,
        priorityDistribution,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get yearly analytics
// @route   GET /api/analytics/yearly
// @access  Private
const getYearlyAnalytics = async (req, res) => {
  try {
    const { year } = req.query;
    const targetYear = year !== undefined ? parseInt(year, 10) : new Date().getFullYear();
    const startDate = new Date(Date.UTC(targetYear, 0, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(targetYear, 11, 31, 23, 59, 59, 999));

    const tasks = await Task.find({
      user: req.user.id,
      selectedDate: { $gte: startDate, $lte: endDate },
    })
      .select('selectedDate status priority xpEarned')
      .lean();

    // Monthly data
    const monthlyData = [];
    for (let i = 0; i < 12; i++) {
      const monthStart = new Date(Date.UTC(targetYear, i, 1, 0, 0, 0, 0));
      const monthEnd = new Date(Date.UTC(targetYear, i + 1, 0, 23, 59, 59, 999));
      const monthTasks = tasks.filter(t =>
        t.selectedDate >= monthStart && t.selectedDate <= monthEnd
      );

      monthlyData.push({
        month: i,
        total: monthTasks.length,
        completed: monthTasks.filter(t => t.status === 'completed').length,
        pending: monthTasks.filter(t => t.status === 'pending').length,
        xpEarned: monthTasks.reduce((sum, t) => sum + (t.xpEarned || 0), 0),
      });
    }

    const totalCompleted = tasks.filter(t => t.status === 'completed').length;
    const totalPending = tasks.filter(t => t.status === 'pending').length;
    const totalTasks = tasks.length;
    const avgMonthlyCompletion = totalTasks > 0 ? Math.round((totalCompleted / totalTasks) * 100) : 0;

    const priorityDistribution = { low: 0, medium: 0, high: 0, urgent: 0 };
    tasks.forEach(task => {
      priorityDistribution[task.priority] = (priorityDistribution[task.priority] || 0) + 1;
    });

    res.json({
      success: true,
      analytics: {
        year: targetYear,
        monthlyData,
        totalCompleted,
        totalTasks,
        avgMonthlyCompletion,
        total: totalTasks,
        completed: totalCompleted,
        pending: totalPending,
        completionRate: avgMonthlyCompletion,
        priorityDistribution,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get contribution heatmap data
// @route   GET /api/analytics/heatmap
// @access  Private
const getHeatmapData = async (req, res) => {
  try {
    const { year } = req.query;
    const targetYear = year !== undefined ? parseInt(year, 10) : new Date().getFullYear();
    const startDate = new Date(Date.UTC(targetYear, 0, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(targetYear, 11, 31, 23, 59, 59, 999));

    const tasks = await Task.find({
      user: req.user.id,
      selectedDate: { $gte: startDate, $lte: endDate },
      status: 'completed',
    })
      .select('selectedDate xpEarned')
      .lean();

    const heatmapData = {};
    tasks.forEach(task => {
      const dateKey = task.selectedDate.toISOString().split('T')[0];
      if (!heatmapData[dateKey]) {
        heatmapData[dateKey] = {
          count: 0,
          xpEarned: 0,
        };
      }
      heatmapData[dateKey].count += 1;
      heatmapData[dateKey].xpEarned += task.xpEarned || 0;
    });

    res.json({ success: true, heatmapData });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get productivity score
// @route   GET /api/analytics/productivity-score
// @access  Private
const getProductivityScore = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    const tasks = await Task.find({ user: req.user.id });
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const totalTasks = tasks.length;
    
    const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
    const streakScore = Math.min(user.currentStreak * 2, 30);
    const consistencyScore = user.longestStreak > 0 ? Math.min((user.currentStreak / user.longestStreak) * 20, 20) : 0;
    const priorityBonus = tasks.filter(t => t.status === 'completed' && (t.priority === 'high' || t.priority === 'urgent')).length * 2;
    
    const productivityScore = Math.min(
      Math.round(completionRate * 0.4 + streakScore + consistencyScore + priorityBonus),
      100
    );

    user.productivityScore = productivityScore;
    await user.save();

    res.json({
      success: true,
      productivityScore,
      breakdown: {
        completionRate: Math.round(completionRate),
        streakScore,
        consistencyScore,
        priorityBonus,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all statistics
// @route   GET /api/analytics/stats
// @access  Private
const getAllStats = async (req, res) => {
  try {
    const now = new Date();
    const dayOfWeek = (now.getDay() + 6) % 7;
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek, 0, 0, 0, 0);
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
    fourteenDaysAgo.setHours(0, 0, 0, 0);

    const [user, tasks, recentTxs, focusSessionsCount, weeklyXPRanking] = await Promise.all([
      User.findById(req.user.id)
        .select('currentStreak longestStreak currentLevel currentXP totalXP productivityScore rank rating focusMinutesTotal')
        .lean(),
      Task.find({ user: req.user.id })
        .select('status priority category selectedDate')
        .lean(),
      XPTransaction.find({
        user: req.user.id,
        createdAt: { $gte: fourteenDaysAgo },
      })
        .select('amount createdAt')
        .lean(),
      FocusSession.countDocuments({
        user: req.user.id,
        mode: { $in: ['pomodoro', 'custom'] },
      }),
      XPTransaction.aggregate([
        { $match: { createdAt: { $gte: weekStart } } },
        { $group: { _id: '$user', weeklyXP: { $sum: '$amount' } } },
        { $sort: { weeklyXP: -1 } },
      ]),
    ]);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const pendingTasks = tasks.filter(t => t.status === 'pending').length;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayUTC = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
    const todayStr = todayUTC.toISOString().split('T')[0];

    const overdueTasks = tasks.filter(t =>
      t.status === 'pending' && new Date(t.selectedDate) < todayUTC
    ).length;

    const todayTasks = tasks.filter(t => t.selectedDate.toISOString().split('T')[0] === todayStr);
    const todayCompleted = todayTasks.filter(t => t.status === 'completed').length;
    const todayPending = todayTasks.filter(t => t.status === 'pending').length;

    const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
    const streakScore = Math.min(user.currentStreak * 2, 30);
    const consistencyScore = user.longestStreak > 0 ? Math.min((user.currentStreak / user.longestStreak) * 20, 20) : 0;
    const priorityBonus = tasks.filter(t => t.status === 'completed' && (t.priority === 'high' || t.priority === 'urgent')).length * 2;
    const productivityScore = Math.min(
      Math.round(completionRate * 0.4 + streakScore + consistencyScore + priorityBonus),
      100
    );

    if (user.productivityScore !== productivityScore) {
      User.updateOne({ _id: req.user.id }, { $set: { productivityScore } }).catch(() => {});
    }

    // Most productive day
    const dayStats = {};
    tasks.forEach(task => {
      if (task.status === 'completed') {
        const day = new Date(task.selectedDate).toLocaleDateString('en-US', { weekday: 'long' });
        dayStats[day] = (dayStats[day] || 0) + 1;
      }
    });
    const mostProductiveDay = Object.entries(dayStats).sort((a, b) => b[1] - a[1])[0] || ['N/A', 0];

    // Category stats
    const categoryStats = {};
    tasks.forEach(task => {
      if (!categoryStats[task.category]) {
        categoryStats[task.category] = { total: 0, completed: 0 };
      }
      categoryStats[task.category].total += 1;
      if (task.status === 'completed') {
        categoryStats[task.category].completed += 1;
      }
    });

    const effectiveTotalXP = Math.max(user.totalXP || 0, user.currentXP || 0);
    const levelInfo = computeLevelFromTotalXP(effectiveTotalXP);
    const rating = calculatePlayerRating({
      totalXP: levelInfo.totalXP,
      completedTasks,
      currentStreak: user.currentStreak || 0,
      longestStreak: user.longestStreak || 0,
      productivityScore,
    });
    const rankInfo = getRankInfo(rating);

    const rankIdx = weeklyXPRanking.findIndex((r) => r._id.toString() === req.user.id.toString());
    const weeklyRank = rankIdx >= 0 ? rankIdx + 1 : null;

    const xpGrowthMap = {};
    for (let i = 0; i < 14; i++) {
      const d = new Date(fourteenDaysAgo);
      d.setDate(fourteenDaysAgo.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      xpGrowthMap[key] = 0;
    }
    recentTxs.forEach((tx) => {
      const d = new Date(tx.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (xpGrowthMap[key] !== undefined) {
        xpGrowthMap[key] += tx.amount || 0;
      }
    });
    const xpGrowth = Object.entries(xpGrowthMap).map(([date, xp]) => ({ date, xp }));

    const completionRatePct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    res.json({
      success: true,
      stats: {
        totalTasks,
        completedTasks,
        pendingTasks,
        overdueTasks,
        todayCompleted,
        todayPending,
        completionRate: completionRatePct,
        currentStreak: user.currentStreak,
        longestStreak: user.longestStreak,
        currentLevel: levelInfo.level,
        currentXP: levelInfo.currentXP,
        xpForNextLevel: levelInfo.xpForNextLevel,
        xpProgressPercent: levelInfo.progressPercent,
        totalXP: levelInfo.totalXP,
        productivityScore,
        rank: rankInfo.currentRank.name,
        rating,
        rankInfo,
        weeklyRank,
        focusSessionsCount,
        focusMinutesTotal: user.focusMinutesTotal || 0,
        mostProductiveDay: mostProductiveDay[0],
        mostProductiveDayCount: mostProductiveDay[1],
        categoryStats,
        xpGrowth,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDailyAnalytics,
  weeklyAnalytics,
  getMonthlyAnalytics,
  getYearlyAnalytics,
  getHeatmapData,
  getProductivityScore,
  getAllStats,
};
