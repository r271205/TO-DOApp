const Task = require('../models/Task');
const User = require('../models/User');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');

// @desc    Get all tasks for a user
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res) => {
  try {
    const { date, status, priority, category, search } = req.query;
    const query = { user: req.user.id };

    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      query.selectedDate = { $gte: startDate, $lt: endDate };
    }

    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (category) query.category = category;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
      ];
    }

    const tasks = await Task.find(query).sort({ selectedDate: -1, createdAt: -1 });
    res.json({ success: true, tasks });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single task
// @route   GET /api/tasks/:id
// @access  Private
const getTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    if (task.user.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }
    res.json({ success: true, task });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create new task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res) => {
  try {
    const taskData = {
      ...req.body,
      user: req.user.id,
    };

    const task = await Task.create(taskData);

    // Create activity
    await Activity.create({
      user: req.user.id,
      type: 'task_created',
      description: `Created task: ${task.title}`,
      metadata: { taskId: task._id },
    });

    // Create reminder notification if set
    if (task.reminder) {
      await Notification.create({
        user: req.user.id,
        type: 'reminder',
        title: 'Task Reminder',
        message: `Reminder for: ${task.title}`,
        relatedTask: task._id,
      });
    }

    res.status(201).json({ success: true, task });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res) => {
  try {
    let task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    if (task.user.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const { user: _user, ...updateData } = req.body;
    task = await Task.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, task });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    if (task.user.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await task.deleteOne();

    // Create activity
    await Activity.create({
      user: req.user.id,
      type: 'task_deleted',
      description: `Deleted task: ${task.title}`,
    });

    res.json({ success: true, message: 'Task deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Complete task
// @route   PUT /api/tasks/:id/complete
// @access  Private
const completeTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    if (task.user.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    if (task.status === 'completed') {
      return res.status(400).json({ message: 'Task already completed' });
    }

    task.status = 'completed';
    task.completedAt = new Date();
    const xpEarned = task.calculateXP();
    task.xpEarned = xpEarned;
    await task.save();

    // Update user XP and streak
    const user = await User.findById(req.user.id);
    user.currentXP += xpEarned;
    user.totalXP += xpEarned;

    // Level up check
    while (user.currentXP >= user.currentLevel * 100) {
      user.currentXP -= user.currentLevel * 100;
      user.currentLevel += 1;

      await Activity.create({
        user: req.user.id,
        type: 'level_up',
        description: `Reached level ${user.currentLevel}!`,
        metadata: { level: user.currentLevel },
      });
    }

    // Update streak (at most once per day)
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);

    const alreadyCompletedToday = await Task.exists({
      user: req.user.id,
      status: 'completed',
      _id: { $ne: task._id },
      completedAt: { $gte: todayStart, $lt: todayEnd },
    });

    if (!alreadyCompletedToday) {
      user.currentStreak += 1;
      if (user.currentStreak > user.longestStreak) {
        user.longestStreak = user.currentStreak;
      }
    }

    await user.save();

    // Create activity
    await Activity.create({
      user: req.user.id,
      type: 'task_completed',
      description: `Completed task: ${task.title}`,
      metadata: { taskId: task._id, xpEarned },
    });

    // Check for badges
    await checkBadges(req.user.id);

    const updatedUser = await User.findById(req.user.id).select('-password');

    res.json({ success: true, task, user: updatedUser });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark task incomplete
// @route   PUT /api/tasks/:id/incomplete
// @access  Private
const markIncomplete = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    if (task.user.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const wasCompleted = task.status === 'completed';
    const xpToDeduct = wasCompleted ? (task.xpEarned || 0) : 0;

    task.status = 'incomplete';
    task.completedAt = null;
    task.xpEarned = 0;
    await task.save();

    let updatedUser = null;
    if (xpToDeduct > 0) {
      const user = await User.findById(req.user.id).select('-password');
      if (user) {
        user.totalXP = Math.max(0, user.totalXP - xpToDeduct);
        user.currentXP -= xpToDeduct;
        while (user.currentXP < 0 && user.currentLevel > 1) {
          user.currentLevel -= 1;
          user.currentXP += user.currentLevel * 100;
        }
        if (user.currentXP < 0) user.currentXP = 0;
        await user.save();
        updatedUser = user;
      }
    }

    res.json({ success: true, task, user: updatedUser });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get calendar data
// @route   GET /api/tasks/calendar
// @access  Private
const getCalendarData = async (req, res) => {
  try {
    const month = parseInt(req.query.month, 10) || (new Date().getMonth() + 1);
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();
    const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    const tasks = await Task.find({
      user: req.user.id,
      selectedDate: { $gte: startDate, $lte: endDate },
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Group by date
    const calendarData = {};
    tasks.forEach(task => {
      const dateKey = task.selectedDate.toISOString().split('T')[0];
      if (!calendarData[dateKey]) {
        calendarData[dateKey] = {
          total: 0,
          completed: 0,
          pending: 0,
          overdue: 0,
        };
      }
      calendarData[dateKey].total += 1;
      if (task.status === 'completed') {
        calendarData[dateKey].completed += 1;
      } else if (task.status === 'pending' && new Date(task.selectedDate) < today) {
        calendarData[dateKey].overdue += 1;
      } else {
        calendarData[dateKey].pending += 1;
      }
    });

    res.json({ success: true, calendarData });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Helper function to check badges
const checkBadges = async (userId) => {
  const user = await User.findById(userId).populate('badges');
  const Badge = require('../models/Badge');
  const allBadges = await Badge.find();

  const completedTasksList = await Task.find({ user: userId, status: 'completed' });
  const completedCount = completedTasksList.length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const todayCompletedCount = completedTasksList.filter(
    t => t.completedAt && t.completedAt >= today && t.completedAt < tomorrow
  ).length;

  for (const badge of allBadges) {
    if (user.badges.some(b => b._id.toString() === badge._id.toString())) {
      continue; // Already earned
    }

    let earned = false;
    switch (badge.requirement) {
      case 'first_task':
        earned = completedCount >= 1;
        break;
      case 'streak_7':
        earned = user.currentStreak >= 7;
        break;
      case 'streak_10':
        earned = user.currentStreak >= 10;
        break;
      case 'streak_30':
        earned = user.currentStreak >= 30;
        break;
      case 'streak_100':
        earned = user.currentStreak >= 100;
        break;
      case 'streak_365':
        earned = user.currentStreak >= 365;
        break;
      case 'tasks_100':
        earned = completedCount >= 100;
        break;
      case 'speed_runner':
        earned = todayCompletedCount >= 10;
        break;
      case 'level_10':
        earned = user.currentLevel >= 10;
        break;
      case 'level_25':
        earned = user.currentLevel >= 25;
        break;
      case 'category_study':
        earned = completedTasksList.filter(t => t.category === 'study').length >= 50;
        break;
      case 'category_coding':
        earned = completedTasksList.filter(t => t.category === 'coding').length >= 50;
        break;
      case 'category_workout':
        earned = completedTasksList.filter(t => t.category === 'workout' || t.category === 'fitness').length >= 50;
        break;
      case 'night_owl':
        earned = completedTasksList.filter(t => t.completedAt && new Date(t.completedAt).getHours() >= 22).length >= 20;
        break;
      case 'early_bird':
        earned = completedTasksList.filter(t => t.completedAt && new Date(t.completedAt).getHours() < 8).length >= 20;
        break;
      default:
        break;
    }

    if (earned) {
      user.badges.push(badge._id);
      user.currentXP += badge.xpReward;
      user.totalXP += badge.xpReward;

      while (user.currentXP >= user.currentLevel * 100) {
        user.currentXP -= user.currentLevel * 100;
        user.currentLevel += 1;
      }

      await Activity.create({
        user: userId,
        type: 'badge_earned',
        description: `Earned badge: ${badge.name}`,
        metadata: { badgeId: badge._id },
      });

      await Notification.create({
        user: userId,
        type: 'achievement',
        title: 'Badge Earned!',
        message: `You earned the ${badge.name} badge!`,
      });
    }
  }

  await user.save();
};

module.exports = {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  completeTask,
  markIncomplete,
  getCalendarData,
};
