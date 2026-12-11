const Battle = require('../models/Battle');
const Friendship = require('../models/Friendship');
const Task = require('../models/Task');
const XPTransaction = require('../models/XPTransaction');
const FocusSession = require('../models/FocusSession');
const User = require('../models/User');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const { grantXP } = require('../utils/awardXP');
const { checkBadges } = require('../utils/badges');

/**
 * Fair battle scoring strictly within [startDate, endDate]:
 * score = xpEarnedInWindow + completedTasks * 10 + Math.round(completionRate * 0.5) + activeDays * 20 + focusSessions * 15
 */
const computeBattleParticipantStats = async (userId, startDate, endDate) => {
  const [tasks, xpTxs, focusSessions] = await Promise.all([
    Task.find({
      user: userId,
      $or: [
        { selectedDate: { $gte: startDate, $lte: endDate } },
        { completedAt: { $gte: startDate, $lte: endDate } },
      ],
    }),
    XPTransaction.find({
      user: userId,
      sourceType: { $in: ['task', 'focus', 'boss', 'challenge'] },
      createdAt: { $gte: startDate, $lte: endDate },
    }),
    FocusSession.countDocuments({
      user: userId,
      mode: { $in: ['pomodoro', 'custom'] },
      completedAt: { $gte: startDate, $lte: endDate },
    }),
  ]);

  const completedTasks = tasks.filter(
    (t) => t.status === 'completed' && t.completedAt && t.completedAt >= startDate && t.completedAt <= endDate
  );
  const totalInWindow = Math.max(tasks.length, completedTasks.length);
  const completionRate = totalInWindow > 0 ? Math.round((completedTasks.length / totalInWindow) * 100) : 0;
  const xpEarned = xpTxs.reduce((sum, tx) => sum + (tx.amount || 0), 0);
  const activeDays = new Set(
    completedTasks.map((t) => new Date(t.completedAt).toISOString().split('T')[0])
  ).size;

  const score = Math.round(
    xpEarned +
    completedTasks.length * 10 +
    completionRate * 0.5 +
    activeDays * 20 +
    focusSessions * 15
  );

  return {
    completedTasks: completedTasks.length,
    totalTasks: totalInWindow,
    completionRate,
    xpEarned,
    activeDays,
    focusSessions,
    score,
  };
};

const finalizeBattleIfExpired = async (battle) => {
  const now = new Date();
  if (battle.status !== 'active' || now <= battle.endDate || battle.rewardsClaimed) {
    return battle;
  }

  const locked = await Battle.findOneAndUpdate(
    { _id: battle._id, status: 'active', rewardsClaimed: false },
    { $set: { status: 'completed', rewardsClaimed: true } },
    { new: true }
  );
  if (!locked) return battle;

  const [cStats, oStats] = await Promise.all([
    computeBattleParticipantStats(locked.challenger, locked.startDate, locked.endDate),
    computeBattleParticipantStats(locked.opponent, locked.startDate, locked.endDate),
  ]);

  let winnerId = null;
  let isDraw = false;
  if (cStats.score > oStats.score) winnerId = locked.challenger;
  else if (oStats.score > cStats.score) winnerId = locked.opponent;
  else isDraw = true;

  locked.winner = winnerId;
  locked.isDraw = isDraw;
  await locked.save();

  if (winnerId) {
    await grantXP({
      userId: winnerId,
      amount: locked.bonusXP || 100,
      sourceType: 'battle',
      sourceId: locked._id.toString(),
      description: `Won 1v1 Productivity Battle "${locked.title}"`,
      metadata: { battleId: locked._id },
    });
    await User.findByIdAndUpdate(winnerId, {
      $addToSet: { 'armory.unlockedItems': 'bg_dragon_vault' },
    });
    await Activity.create({
      user: winnerId,
      type: 'battle_won',
      description: `Won 1v1 Battle "${locked.title}" (+${locked.bonusXP || 100} XP)!`,
    });
    await Notification.create({
      user: winnerId,
      type: 'battle',
      title: '1v1 Battle Victory!',
      message: `You won "${locked.title}" and earned +${locked.bonusXP || 100} XP!`,
    });
    const loserId = winnerId.toString() === locked.challenger.toString() ? locked.opponent : locked.challenger;
    await Notification.create({
      user: loserId,
      type: 'battle',
      title: '1v1 Battle Ended',
      message: `Battle "${locked.title}" finished. Final score: ${cStats.score} vs ${oStats.score}.`,
    });
    await checkBadges(winnerId);
  } else {
    // Draw: grant half bonus to both
    const drawXP = Math.round((locked.bonusXP || 100) / 2);
    for (const uid of [locked.challenger, locked.opponent]) {
      await grantXP({
        userId: uid,
        amount: drawXP,
        sourceType: 'battle',
        sourceId: `${locked._id}:${uid}`,
        description: `1v1 Battle Draw "${locked.title}"`,
      });
    }
  }

  return locked;
};

// @desc    Get all user battles (with live scores & auto-finalization)
// @route   GET /api/battles
// @access  Private
const getBattles = async (req, res) => {
  try {
    const rawBattles = await Battle.find({
      $or: [{ challenger: req.user.id }, { opponent: req.user.id }],
    })
      .populate('challenger', 'name username avatar currentLevel rank')
      .populate('opponent', 'name username avatar currentLevel rank')
      .sort({ createdAt: -1 })
      .limit(30);

    const battles = await Promise.all(
      rawBattles.map(async (b) => {
        const updated = await finalizeBattleIfExpired(b);
        const populated = updated === b
          ? b
          : await Battle.findById(b._id)
              .populate('challenger', 'name username avatar currentLevel rank')
              .populate('opponent', 'name username avatar currentLevel rank');

        let challengerStats = null;
        let opponentStats = null;
        if (populated.status === 'active' || populated.status === 'completed') {
          [challengerStats, opponentStats] = await Promise.all([
            computeBattleParticipantStats(populated.challenger._id, populated.startDate, populated.endDate),
            computeBattleParticipantStats(populated.opponent._id, populated.startDate, populated.endDate),
          ]);
        }

        return {
          ...populated.toObject(),
          challengerStats,
          opponentStats,
        };
      })
    );

    res.json({ success: true, battles });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Invite a friend to a 1v1 battle
// @route   POST /api/battles/invite
// @access  Private
const inviteBattle = async (req, res) => {
  try {
    const { opponentId, title = '7-Day Productivity Duel', durationDays = 7 } = req.body;
    if (!opponentId) {
      return res.status(400).json({ message: 'Opponent is required' });
    }
    if (opponentId === req.user.id) {
      return res.status(400).json({ message: 'Cannot battle yourself' });
    }

    const areFriends = await Friendship.exists({
      status: 'accepted',
      $or: [
        { requester: req.user.id, recipient: opponentId },
        { requester: opponentId, recipient: req.user.id },
      ],
    });
    if (!areFriends) {
      return res.status(400).json({ message: 'You can only challenge accepted friends to a 1v1 battle' });
    }

    const activeOrPending = await Battle.exists({
      status: { $in: ['pending', 'active'] },
      $or: [
        { challenger: req.user.id, opponent: opponentId },
        { challenger: opponentId, opponent: req.user.id },
      ],
    });
    if (activeOrPending) {
      return res.status(400).json({ message: 'You already have an active or pending battle with this player' });
    }

    const days = Math.max(1, Math.min(14, Math.round(Number(durationDays) || 7)));
    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + days * 24 * 60 * 60 * 1000);

    const battle = await Battle.create({
      challenger: req.user.id,
      opponent: opponentId,
      title: String(title).trim().slice(0, 80) || `${days}-Day Productivity Duel`,
      durationDays: days,
      startDate,
      endDate,
      status: 'pending',
      bonusXP: days >= 7 ? 120 : 60,
    });

    await Notification.create({
      user: opponentId,
      type: 'battle',
      title: '1v1 Battle Challenge!',
      message: `${req.user.name} challenged you to "${battle.title}" (${days} days)!`,
    });

    res.status(201).json({ success: true, battle });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Accept or reject a 1v1 battle invitation
// @route   PUT /api/battles/:id/respond
// @access  Private
const respondBattle = async (req, res) => {
  try {
    const { action } = req.body;
    if (!['accept', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Action must be accept or reject' });
    }

    const battle = await Battle.findById(req.params.id);
    if (!battle) {
      return res.status(404).json({ message: 'Battle not found' });
    }
    if (battle.opponent.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'Only the invited opponent can respond' });
    }
    if (battle.status !== 'pending') {
      return res.status(400).json({ message: 'Battle invitation already handled' });
    }

    if (action === 'accept') {
      const start = new Date();
      const end = new Date(start.getTime() + battle.durationDays * 24 * 60 * 60 * 1000);
      battle.status = 'active';
      battle.startDate = start;
      battle.endDate = end;
      await battle.save();

      await Notification.create({
        user: battle.challenger,
        type: 'battle',
        title: 'Battle Accepted!',
        message: `${req.user.name} accepted your "${battle.title}" challenge!`,
      });
    } else {
      battle.status = 'rejected';
      await battle.save();
    }

    res.json({ success: true, battle });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getBattles,
  inviteBattle,
  respondBattle,
};
