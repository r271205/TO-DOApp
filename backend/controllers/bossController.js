const BossBattle = require('../models/BossBattle');
const Task = require('../models/Task');
const User = require('../models/User');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const { grantXP, syncUserProgression, formatUserPayload } = require('../utils/awardXP');
const { awardSkillXP } = require('../utils/skills');
const { checkBadges } = require('../utils/badges');

const BOSS_DIFFICULTY_XP = {
  easy: 20,
  normal: 35,
  hard: 50,
  epic: 75,
  legendary: 100,
};

const getTodayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const getDailyResetTime = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
};

// @desc    Get today's active Daily Boss Battle
// @route   GET /api/boss/today
// @access  Private
const getTodayBoss = async (req, res) => {
  try {
    const dateKey = getTodayKey();
    // Mark past active bosses as expired
    await BossBattle.updateMany(
      { user: req.user.id, dateKey: { $lt: dateKey }, status: { $in: ['active', 'in_progress'] } },
      { $set: { status: 'expired' } }
    );

    const boss = await BossBattle.findOne({ user: req.user.id, dateKey }).populate('task');
    res.json({
      success: true,
      boss,
      resetAt: getDailyResetTime(),
      difficultyXP: BOSS_DIFFICULTY_XP,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Select or configure today's Daily Boss Battle (one per day)
// @route   POST /api/boss/select
// @access  Private
const selectDailyBoss = async (req, res) => {
  try {
    const { taskId, bossName, difficulty = 'hard', bonusXP } = req.body;
    if (!taskId) {
      return res.status(400).json({ message: 'Please select a mission for the Boss Battle' });
    }

    const task = await Task.findOne({ _id: taskId, user: req.user.id });
    if (!task) {
      return res.status(404).json({ message: 'Mission not found' });
    }

    const validDiff = BOSS_DIFFICULTY_XP[difficulty] ? difficulty : 'hard';
    const configuredBonus = bonusXP !== undefined
      ? Math.max(10, Math.min(250, Math.round(Number(bonusXP) || BOSS_DIFFICULTY_XP[validDiff])))
      : BOSS_DIFFICULTY_XP[validDiff];

    const dateKey = getTodayKey();
    const existing = await BossBattle.findOne({ user: req.user.id, dateKey });
    if (existing && existing.status === 'defeated') {
      return res.status(400).json({ message: 'Today\'s Boss Battle has already been defeated!' });
    }

    const cleanBossName = (bossName || `Overlord: ${task.title}`).trim().slice(0, 80);

    const boss = existing
      ? await BossBattle.findByIdAndUpdate(
          existing._id,
          {
            task: task._id,
            bossName: cleanBossName,
            missionTitle: task.title,
            missionDescription: task.description || '',
            difficulty: validDiff,
            bonusXP: configuredBonus,
            status: 'active',
          },
          { new: true }
        ).populate('task')
      : await BossBattle.create({
          user: req.user.id,
          dateKey,
          task: task._id,
          bossName: cleanBossName,
          missionTitle: task.title,
          missionDescription: task.description || '',
          difficulty: validDiff,
          bonusXP: configuredBonus,
          status: 'active',
        });

    const populated = await BossBattle.findById(boss._id).populate('task');

    res.status(201).json({
      success: true,
      boss: populated,
      resetAt: getDailyResetTime(),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Start today's Boss Battle encounter
// @route   PUT /api/boss/start
// @access  Private
const startDailyBoss = async (req, res) => {
  try {
    const dateKey = getTodayKey();
    const boss = await BossBattle.findOneAndUpdate(
      { user: req.user.id, dateKey, status: 'active' },
      { $set: { status: 'in_progress', startedAt: new Date() } },
      { new: true }
    ).populate('task');

    if (!boss) {
      return res.status(404).json({ message: 'No active Daily Boss found to start' });
    }

    res.json({ success: true, boss });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Complete & defeat today's Daily Boss Battle (atomic duplicate-reward guard)
// @route   PUT /api/boss/complete
// @access  Private
const completeDailyBoss = async (req, res) => {
  try {
    const dateKey = getTodayKey();
    const boss = await BossBattle.findOneAndUpdate(
      {
        user: req.user.id,
        dateKey,
        status: { $in: ['active', 'in_progress'] },
        bonusAwarded: false,
      },
      {
        $set: {
          status: 'defeated',
          defeatedAt: new Date(),
          bonusAwarded: true,
        },
      },
      { new: true }
    );

    if (!boss) {
      return res.status(400).json({ message: 'No active undefeated Boss Battle found for today' });
    }

    let taskXP = 0;
    const task = await Task.findOne({ _id: boss.task, user: req.user.id });
    if (task && task.status !== 'completed') {
      task.status = 'completed';
      task.completedAt = new Date();
      if (!task.xpAwarded) {
        const potential = task.calculateXP();
        const taskGrant = await grantXP({
          userId: req.user.id,
          amount: potential,
          sourceType: 'task',
          sourceId: task._id.toString(),
          description: `Boss Mission completed: ${task.title}`,
          metadata: { taskId: task._id, isBoss: true },
        });
        if (taskGrant.awarded) {
          taskXP = taskGrant.amount;
          task.xpEarned = taskXP;
          task.xpAwarded = true;
          await awardSkillXP(req.user.id, task.category, taskXP);
        }
      }
      await task.save();
    }

    const bossGrant = await grantXP({
      userId: req.user.id,
      amount: boss.bonusXP,
      sourceType: 'boss',
      sourceId: boss._id.toString(),
      description: `Defeated Daily Boss "${boss.bossName}"`,
      metadata: { bossId: boss._id, difficulty: boss.difficulty },
    });

    const totalEarned = taskXP + (bossGrant.awarded ? bossGrant.amount : 0);

    await Activity.create({
      user: req.user.id,
      type: 'boss_defeated',
      description: `Defeated Daily Boss "${boss.bossName}" (+${totalEarned} XP)!`,
      metadata: { bossId: boss._id, difficulty: boss.difficulty, xpEarned: totalEarned },
    });

    await Notification.create({
      user: req.user.id,
      type: 'boss',
      title: 'Boss Defeated!',
      message: `Victory over "${boss.bossName}"! You earned +${totalEarned} XP.`,
    });

    const newlyUnlockedBadges = await checkBadges(req.user.id);
    const updatedUser = await User.findById(req.user.id).populate('badges');
    await syncUserProgression(updatedUser);
    await updatedUser.populate('badges');

    const populatedBoss = await BossBattle.findById(boss._id).populate('task');

    res.json({
      success: true,
      boss: populatedBoss,
      xpEarned: totalEarned,
      bonusXP: bossGrant.awarded ? bossGrant.amount : 0,
      leveledUp: Boolean(bossGrant.progression?.leveledUp),
      rankedUp: Boolean(bossGrant.progression?.rankedUp),
      newlyUnlockedBadges,
      user: formatUserPayload(updatedUser),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get boss battle history
// @route   GET /api/boss/history
// @access  Private
const getBossHistory = async (req, res) => {
  try {
    const history = await BossBattle.find({ user: req.user.id })
      .populate('task', 'title category difficulty priority')
      .sort({ dateKey: -1 })
      .limit(30);

    const defeatedCount = history.filter((b) => b.status === 'defeated').length;
    res.json({
      success: true,
      history,
      stats: {
        total: history.length,
        defeated: defeatedCount,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getTodayBoss,
  selectDailyBoss,
  startDailyBoss,
  completeDailyBoss,
  getBossHistory,
};
