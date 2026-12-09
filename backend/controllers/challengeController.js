const Task = require('../models/Task');
const User = require('../models/User');
const Notification = require('../models/Notification');

const challenges = [
  {
    id: 'complete_5_tasks',
    title: 'Complete 5 Tasks',
    description: 'Complete 5 tasks today',
    type: 'completion',
    target: 5,
    xpReward: 25,
  },
  {
    id: 'complete_high_priority',
    title: 'High Priority Focus',
    description: 'Complete a high priority task',
    type: 'priority',
    target: 1,
    xpReward: 30,
  },
  {
    id: 'no_pending',
    title: 'Clean Slate',
    description: 'Have no pending tasks',
    type: 'pending',
    target: 0,
    xpReward: 50,
  },
  {
    id: 'study_3_hours',
    title: 'Study Session',
    description: 'Complete 3 hours of study tasks',
    type: 'category_time',
    category: 'study',
    target: 180, // minutes
    xpReward: 40,
  },
  {
    id: 'workout',
    title: 'Get Moving',
    description: 'Complete a workout task',
    type: 'category',
    category: 'workout',
    target: 1,
    xpReward: 20,
  },
  {
    id: 'read_book',
    title: 'Book Worm',
    description: 'Complete a reading task',
    type: 'category',
    category: 'reading',
    target: 1,
    xpReward: 20,
  },
];

// @desc    Get daily challenge
// @route   GET /api/challenges/daily
// @access  Private
const getDailyChallenge = async (req, res) => {
  try {
    // Rotate challenge daily based on day number
    const now = new Date();
    const localDayNumber = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    const challengeIndex = localDayNumber % challenges.length;
    const challenge = challenges[challengeIndex];

    // Check progress
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const todayUTCStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const todayUTCEnd = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999));

    const [todayTasks, claimedNotification] = await Promise.all([
      Task.find({
        user: req.user.id,
        $or: [
          { selectedDate: { $gte: todayStart, $lte: todayEnd } },
          { selectedDate: { $gte: todayUTCStart, $lte: todayUTCEnd } },
        ],
      }),
      Notification.findOne({
        user: req.user.id,
        type: 'challenge',
        createdAt: { $gte: todayStart, $lte: todayEnd },
      }),
    ]);

    const claimed = Boolean(claimedNotification);

    let progress = 0;
    let completed = false;

    switch (challenge.type) {
      case 'completion':
        progress = todayTasks.filter(t => t.status === 'completed').length;
        completed = progress >= challenge.target;
        break;
      case 'priority':
        progress = todayTasks.filter(t => t.status === 'completed' && t.priority === 'high').length;
        completed = progress >= challenge.target;
        break;
      case 'pending':
        progress = todayTasks.filter(t => t.status === 'pending').length;
        completed = progress === challenge.target;
        break;
      case 'category':
        progress = todayTasks.filter(t => t.status === 'completed' && t.category === challenge.category).length;
        completed = progress >= challenge.target;
        break;
      case 'category_time':
        progress = todayTasks
          .filter(t => t.status === 'completed' && t.category === challenge.category)
          .reduce((sum, t) => sum + (t.estimatedTime || 0), 0);
        completed = progress >= challenge.target;
        break;
    }

    res.json({
      success: true,
      challenge: {
        ...challenge,
        progress,
        completed: completed || claimed,
        claimed,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Complete daily challenge
// @route   POST /api/challenges/complete
// @access  Private
const completeChallenge = async (req, res) => {
  try {
    const { challengeId } = req.body;
    const challenge = challenges.find(c => c.id === challengeId);

    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const alreadyClaimed = await Notification.findOne({
      user: req.user.id,
      type: 'challenge',
      createdAt: { $gte: todayStart, $lte: todayEnd },
    });

    if (alreadyClaimed) {
      return res.status(400).json({ message: 'Daily challenge already completed today' });
    }

    // Award XP
    const user = await User.findById(req.user.id);
    user.currentXP += challenge.xpReward;
    user.totalXP += challenge.xpReward;

    // Level up check
    while (user.currentXP >= user.currentLevel * 100) {
      user.currentXP -= user.currentLevel * 100;
      user.currentLevel += 1;
    }

    await user.save();

    // Create notification
    await Notification.create({
      user: req.user.id,
      type: 'challenge',
      title: 'Challenge Complete!',
      message: `You completed "${challenge.title}" and earned ${challenge.xpReward} XP!`,
    });

    res.json({
      success: true,
      message: 'Challenge completed!',
      xpEarned: challenge.xpReward,
      user: {
        currentLevel: user.currentLevel,
        currentXP: user.currentXP,
        totalXP: user.totalXP,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDailyChallenge,
  completeChallenge,
};
