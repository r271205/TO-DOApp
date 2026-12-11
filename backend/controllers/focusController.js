const FocusSession = require('../models/FocusSession');
const User = require('../models/User');
const Activity = require('../models/Activity');
const { grantXP, formatUserPayload } = require('../utils/awardXP');
const { checkBadges } = require('../utils/badges');

// @desc    Complete and record a focus session
// @route   POST /api/focus/sessions
// @access  Private
const completeFocusSession = async (req, res) => {
  try {
    const { mode = 'pomodoro', durationMinutes = 25, taskTitle = '' } = req.body;
    const validModes = ['pomodoro', 'shortBreak', 'longBreak', 'custom'];
    if (!validModes.includes(mode)) {
      return res.status(400).json({ message: 'Invalid focus mode' });
    }

    const minutes = Math.max(1, Math.min(240, Math.round(Number(durationMinutes) || 25)));
    const isFocusWork = mode === 'pomodoro' || mode === 'custom';
    // Award 1 XP per 2 minutes of focused work (min 5 mins for XP, max 60 XP per session)
    const xpEarned = isFocusWork && minutes >= 5 ? Math.min(60, Math.max(5, Math.floor(minutes / 2))) : 0;

    const session = await FocusSession.create({
      user: req.user.id,
      mode,
      durationMinutes: minutes,
      xpEarned,
      taskTitle: String(taskTitle || '').slice(0, 120),
    });

    if (isFocusWork) {
      await User.findByIdAndUpdate(req.user.id, {
        $inc: {
          focusMinutesTotal: minutes,
          focusSessionsCount: 1,
        },
      });
    }

    let grantResult = null;
    if (xpEarned > 0) {
      grantResult = await grantXP({
        userId: req.user.id,
        amount: xpEarned,
        sourceType: 'focus',
        sourceId: session._id.toString(),
        description: `Completed ${minutes}m focus session${taskTitle ? `: ${taskTitle}` : ''}`,
        metadata: { sessionId: session._id, minutes, mode },
      });

      await Activity.create({
        user: req.user.id,
        type: 'focus_completed',
        description: `Completed a ${minutes}-minute focus session (+${xpEarned} XP)`,
        metadata: { sessionId: session._id, minutes, xpEarned },
      });
    }

    const newlyUnlockedBadges = await checkBadges(req.user.id);
    const updatedUser = await User.findById(req.user.id).populate('badges');

    res.status(201).json({
      success: true,
      session,
      xpEarned,
      leveledUp: Boolean(grantResult?.progression?.leveledUp),
      rankedUp: Boolean(grantResult?.progression?.rankedUp),
      newlyUnlockedBadges,
      user: formatUserPayload(updatedUser),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user's focus sessions and daily/overall stats
// @route   GET /api/focus/sessions
// @access  Private
const getFocusStats = async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [sessions, allFocusSessions] = await Promise.all([
      FocusSession.find({ user: req.user.id }).sort({ completedAt: -1 }).limit(30),
      FocusSession.find({ user: req.user.id, mode: { $in: ['pomodoro', 'custom'] } }),
    ]);

    const todaySessionsList = allFocusSessions.filter((s) => s.completedAt >= todayStart);
    const todayMinutes = todaySessionsList.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
    const todayXP = todaySessionsList.reduce((sum, s) => sum + (s.xpEarned || 0), 0);
    const totalMinutes = allFocusSessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
    const totalFocusXP = allFocusSessions.reduce((sum, s) => sum + (s.xpEarned || 0), 0);

    res.json({
      success: true,
      sessions,
      stats: {
        todaySessions: todaySessionsList.length,
        todayMinutes,
        todayXP,
        totalSessions: allFocusSessions.length,
        totalMinutes,
        totalFocusXP,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  completeFocusSession,
  getFocusStats,
};
