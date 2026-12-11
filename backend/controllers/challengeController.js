const Task = require('../models/Task');
const User = require('../models/User');
const FocusSession = require('../models/FocusSession');
const ChallengeClaim = require('../models/ChallengeClaim');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const { grantXP, formatUserPayload } = require('../utils/awardXP');
const { checkBadges } = require('../utils/badges');

const DAILY_CHALLENGES = [
  {
    id: 'daily_complete_5',
    periodType: 'daily',
    title: 'Mission Blitz',
    description: 'Complete 5 missions today',
    type: 'daily_completions',
    target: 5,
    xpReward: 40,
  },
  {
    id: 'daily_high_priority_2',
    periodType: 'daily',
    title: 'Priority Strike',
    description: 'Complete 2 high or urgent priority missions today',
    type: 'daily_high_priority',
    target: 2,
    xpReward: 35,
  },
  {
    id: 'daily_clear_today',
    periodType: 'daily',
    title: 'Clean Slate',
    description: 'Finish all today\'s missions (at least 1 mission scheduled)',
    type: 'daily_all_done',
    target: 1,
    xpReward: 50,
  },
  {
    id: 'daily_focus_25',
    periodType: 'daily',
    title: 'Deep Focus',
    description: 'Complete a 25-minute Focus Mode session today',
    type: 'daily_focus_minutes',
    target: 25,
    xpReward: 30,
  },
];

const WEEKLY_CHALLENGES = [
  {
    id: 'weekly_complete_30',
    periodType: 'weekly',
    title: 'Weekly Vanguard',
    description: 'Complete 30 missions this week',
    type: 'weekly_completions',
    target: 30,
    xpReward: 150,
  },
  {
    id: 'weekly_streak_5',
    periodType: 'weekly',
    title: 'Iron Consistency',
    description: 'Maintain at least a 5-day streak',
    type: 'streak_min',
    target: 5,
    xpReward: 120,
  },
  {
    id: 'weekly_xp_500',
    periodType: 'weekly',
    title: 'XP Grinder',
    description: 'Earn 500 XP this week',
    type: 'weekly_xp',
    target: 500,
    xpReward: 150,
  },
  {
    id: 'weekly_focus_5',
    periodType: 'weekly',
    title: 'Flow State',
    description: 'Complete 5 Focus Mode sessions this week',
    type: 'weekly_focus_sessions',
    target: 5,
    xpReward: 125,
  },
];

const MONTHLY_CHALLENGES = [
  {
    id: 'monthly_complete_100',
    periodType: 'monthly',
    title: 'Century Conqueror',
    description: 'Complete 100 missions this month',
    type: 'monthly_completions',
    target: 100,
    xpReward: 400,
  },
  {
    id: 'monthly_consistency_20',
    periodType: 'monthly',
    title: 'Monthly Tactician',
    description: 'Complete missions on 20 days this month',
    type: 'monthly_active_days',
    target: 20,
    xpReward: 350,
  },
  {
    id: 'monthly_high_priority_20',
    periodType: 'monthly',
    title: 'Boss Slayer',
    description: 'Complete 20 high or urgent priority missions this month',
    type: 'monthly_high_priority',
    target: 20,
    xpReward: 300,
  },
];

const getPeriodKeysAndBounds = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  const dailyStart = new Date(y, m, d, 0, 0, 0, 0);
  const dailyEnd = new Date(y, m, d, 23, 59, 59, 999);
  const dailyUTCKey = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  // Monday-start week
  const dayOfWeek = (now.getDay() + 6) % 7;
  const weekStart = new Date(y, m, d - dayOfWeek, 0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);
  const weekKey = `W-${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, '0')}-${String(weekStart.getDate()).padStart(2, '0')}`;

  const monthStart = new Date(y, m, 1, 0, 0, 0, 0);
  const monthEnd = new Date(y, m + 1, 0, 23, 59, 59, 999);
  const monthKey = `M-${y}-${String(m + 1).padStart(2, '0')}`;

  return {
    daily: { key: dailyUTCKey, start: dailyStart, end: dailyEnd, deadline: dailyEnd },
    weekly: { key: weekKey, start: weekStart, end: weekEnd, deadline: weekEnd },
    monthly: { key: monthKey, start: monthStart, end: monthEnd, deadline: monthEnd },
  };
};

const evaluateChallengeSet = async (userId) => {
  const bounds = getPeriodKeysAndBounds();
  const user = await User.findById(userId);
  const XPTransaction = require('../models/XPTransaction');

  const [
    allMonthTasks,
    monthFocusSessions,
    weeklyXPTxs,
    claims,
  ] = await Promise.all([
    Task.find({
      user: userId,
      $or: [
        { selectedDate: { $gte: bounds.monthly.start, $lte: bounds.monthly.end } },
        { completedAt: { $gte: bounds.weekly.start, $lte: bounds.monthly.end } },
      ],
    }),
    FocusSession.find({
      user: userId,
      mode: { $in: ['pomodoro', 'custom'] },
      completedAt: { $gte: bounds.monthly.start, $lte: bounds.monthly.end },
    }),
    XPTransaction.find({
      user: userId,
      createdAt: { $gte: bounds.weekly.start, $lte: bounds.weekly.end },
    }),
    ChallengeClaim.find({
      user: userId,
      periodKey: { $in: [bounds.daily.key, bounds.weekly.key, bounds.monthly.key] },
    }),
  ]);

  const claimSet = new Set(claims.map((c) => `${c.challengeId}:${c.periodKey}`));

  const todayTasks = allMonthTasks.filter((t) => {
    const key = t.selectedDate?.toISOString().split('T')[0];
    const doneKey = t.completedAt?.toISOString().split('T')[0];
    return key === bounds.daily.key || doneKey === bounds.daily.key;
  });

  const todayCompleted = todayTasks.filter((t) => t.status === 'completed');
  const todayScheduled = allMonthTasks.filter(
    (t) => t.selectedDate?.toISOString().split('T')[0] === bounds.daily.key
  );

  const weekCompleted = allMonthTasks.filter(
    (t) => t.status === 'completed' && t.completedAt && t.completedAt >= bounds.weekly.start && t.completedAt <= bounds.weekly.end
  );
  const monthCompleted = allMonthTasks.filter(
    (t) => t.status === 'completed' && t.completedAt && t.completedAt >= bounds.monthly.start && t.completedAt <= bounds.monthly.end
  );

  const todayFocusMinutes = monthFocusSessions
    .filter((s) => s.completedAt >= bounds.daily.start && s.completedAt <= bounds.daily.end)
    .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);

  const weeklyFocusSessions = monthFocusSessions.filter(
    (s) => s.completedAt >= bounds.weekly.start && s.completedAt <= bounds.weekly.end
  ).length;

  const weeklyXP = weeklyXPTxs.reduce((sum, tx) => sum + (tx.amount || 0), 0);
  const monthActiveDays = new Set(
    monthCompleted.map((t) => t.completedAt.toISOString().split('T')[0])
  ).size;

  const computeProgress = (ch) => {
    switch (ch.type) {
      case 'daily_completions':
        return Math.min(todayCompleted.length, ch.target);
      case 'daily_high_priority':
        return Math.min(
          todayCompleted.filter((t) => t.priority === 'high' || t.priority === 'urgent').length,
          ch.target
        );
      case 'daily_all_done': {
        if (todayScheduled.length === 0) return 0;
        const allDone = todayScheduled.every((t) => t.status === 'completed');
        return allDone ? 1 : 0;
      }
      case 'daily_focus_minutes':
        return Math.min(todayFocusMinutes, ch.target);
      case 'weekly_completions':
        return Math.min(weekCompleted.length, ch.target);
      case 'streak_min':
        return Math.min(user?.currentStreak || 0, ch.target);
      case 'weekly_xp':
        return Math.min(weeklyXP, ch.target);
      case 'weekly_focus_sessions':
        return Math.min(weeklyFocusSessions, ch.target);
      case 'monthly_completions':
        return Math.min(monthCompleted.length, ch.target);
      case 'monthly_active_days':
        return Math.min(monthActiveDays, ch.target);
      case 'monthly_high_priority':
        return Math.min(
          monthCompleted.filter((t) => t.priority === 'high' || t.priority === 'urgent').length,
          ch.target
        );
      default:
        return 0;
    }
  };

  const enrich = (list, periodInfo) =>
    list.map((ch) => {
      const progress = computeProgress(ch);
      const eligible = progress >= ch.target;
      const claimed = claimSet.has(`${ch.id}:${periodInfo.key}`);
      return {
        ...ch,
        periodKey: periodInfo.key,
        deadline: periodInfo.deadline,
        progress,
        eligible,
        claimed,
        completed: claimed || eligible,
      };
    });

  return {
    daily: enrich(DAILY_CHALLENGES, bounds.daily),
    weekly: enrich(WEEKLY_CHALLENGES, bounds.weekly),
    monthly: enrich(MONTHLY_CHALLENGES, bounds.monthly),
  };
};

// @desc    Get all challenges (daily, weekly, monthly)
// @route   GET /api/challenges
// @access  Private
const getChallenges = async (req, res) => {
  try {
    const challenges = await evaluateChallengeSet(req.user.id);
    res.json({ success: true, challenges });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get daily featured challenge (backward compatible + enriched)
// @route   GET /api/challenges/daily
// @access  Private
const getDailyChallenge = async (req, res) => {
  try {
    const challenges = await evaluateChallengeSet(req.user.id);
    const now = new Date();
    const dayIdx = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000) % challenges.daily.length;
    const featured = challenges.daily[dayIdx];

    res.json({
      success: true,
      challenge: featured,
      dailyChallenges: challenges.daily,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Claim a completed challenge reward (server-verified & duplicate-proof)
// @route   POST /api/challenges/complete
// @access  Private
const completeChallenge = async (req, res) => {
  try {
    const { challengeId } = req.body;
    const allSets = await evaluateChallengeSet(req.user.id);
    const allChallenges = [...allSets.daily, ...allSets.weekly, ...allSets.monthly];
    const challenge = allChallenges.find((c) => c.id === challengeId);

    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }

    if (challenge.claimed) {
      return res.status(400).json({ message: 'Reward already claimed for this period' });
    }

    if (!challenge.eligible) {
      return res.status(400).json({
        message: `Challenge requirements not met yet (${challenge.progress}/${challenge.target})`,
      });
    }

    // Atomic claim record (unique index prevents double claim)
    try {
      await ChallengeClaim.create({
        user: req.user.id,
        challengeId: challenge.id,
        periodType: challenge.periodType,
        periodKey: challenge.periodKey,
        xpReward: challenge.xpReward,
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(400).json({ message: 'Reward already claimed for this period' });
      }
      throw err;
    }

    const grantResult = await grantXP({
      userId: req.user.id,
      amount: challenge.xpReward,
      sourceType: 'challenge',
      sourceId: `${challenge.id}:${challenge.periodKey}`,
      description: `Completed ${challenge.periodType} challenge: ${challenge.title}`,
      metadata: { challengeId: challenge.id, periodType: challenge.periodType, periodKey: challenge.periodKey },
    });

    await Activity.create({
      user: req.user.id,
      type: 'challenge_completed',
      description: `Completed challenge "${challenge.title}" (+${challenge.xpReward} XP)`,
      metadata: { challengeId: challenge.id, xpReward: challenge.xpReward },
    });

    await Notification.create({
      user: req.user.id,
      type: 'challenge',
      title: 'Challenge Complete!',
      message: `You completed "${challenge.title}" and earned ${challenge.xpReward} XP!`,
    });

    const newlyUnlockedBadges = await checkBadges(req.user.id);
    const refreshedUser = await User.findById(req.user.id).populate('badges');

    res.json({
      success: true,
      message: 'Challenge reward claimed!',
      xpEarned: grantResult.amount,
      leveledUp: Boolean(grantResult.progression?.leveledUp),
      rankedUp: Boolean(grantResult.progression?.rankedUp),
      newlyUnlockedBadges,
      user: formatUserPayload(refreshedUser),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getChallenges,
  getDailyChallenge,
  completeChallenge,
};
