const Task = require('../models/Task');
const User = require('../models/User');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const { grantXP, syncUserProgression, formatUserPayload } = require('../utils/awardXP');
const { checkBadges } = require('../utils/badges');
const { awardSkillXP } = require('../utils/skills');

// @desc    Get all tasks for a user
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res) => {
  try {
    const { date, status, priority, difficulty, category, search } = req.query;
    const query = { user: req.user.id };

    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      query.selectedDate = { $gte: startDate, $lt: endDate };
    }

    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (difficulty) query.difficulty = difficulty;
    if (category) query.category = category;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
      ];
    }

    const tasks = await Task.find(query)
      .select('-attachments')
      .sort({ order: 1, selectedDate: -1, createdAt: -1 })
      .lean();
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
    const {
      title,
      description,
      selectedDate,
      startTime,
      endTime,
      priority,
      difficulty,
      category,
      checklist,
      tags,
      estimatedTime,
      reminder,
      repeat,
      notes,
    } = req.body;

    if (!title || !selectedDate) {
      return res.status(400).json({ message: 'Title and date are required' });
    }

    const lastTask = await Task.findOne({ user: req.user.id }).sort({ order: -1 }).select('order');
    const nextOrder = lastTask ? (lastTask.order || 0) + 1 : 0;

    const task = await Task.create({
      user: req.user.id,
      title,
      description,
      selectedDate,
      startTime,
      endTime,
      priority,
      difficulty,
      category,
      checklist,
      tags,
      estimatedTime,
      reminder,
      repeat,
      notes,
      order: nextOrder,
    });

    await Activity.create({
      user: req.user.id,
      type: 'task_created',
      description: `Created mission: ${task.title}`,
      metadata: { taskId: task._id, difficulty: task.difficulty },
    });

    if (task.reminder) {
      await Notification.create({
        user: req.user.id,
        type: 'reminder',
        title: 'Mission Reminder',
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

    // Never allow client to mutate XP/ownership fields directly
    const {
      user: _user,
      xpEarned: _xpEarned,
      xpAwarded: _xpAwarded,
      status: _status,
      completedAt: _completedAt,
      ...updateData
    } = req.body;

    task = await Task.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, task });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reorder tasks (drag-and-drop)
// @route   PUT /api/tasks/reorder
// @access  Private
const reorderTasks = async (req, res) => {
  try {
    const { orderedIds } = req.body;
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return res.status(400).json({ message: 'orderedIds array is required' });
    }

    const bulkOps = orderedIds.map((id, index) => ({
      updateOne: {
        filter: { _id: id, user: req.user.id },
        update: { $set: { order: index } },
      },
    }));

    await Task.bulkWrite(bulkOps);
    res.json({ success: true, message: 'Missions reordered' });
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

    const user = await User.findById(req.user.id);
    if (user) {
      await syncUserProgression(user);
    }

    await Activity.create({
      user: req.user.id,
      type: 'task_deleted',
      description: `Deleted mission: ${task.title}`,
    });

    res.json({ success: true, message: 'Task deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Complete task (atomic guard prevents duplicate XP farming)
// @route   PUT /api/tasks/:id/complete
// @access  Private
const completeTask = async (req, res) => {
  try {
    // Single atomic transition avoids extra findById roundtrip in the happy path
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id, status: { $ne: 'completed' } },
      { $set: { status: 'completed', completedAt: new Date() } },
      { new: true }
    );

    if (!task) {
      const existingTask = await Task.findById(req.params.id).select('user status').lean();
      if (!existingTask) {
        return res.status(404).json({ message: 'Task not found' });
      }
      if (existingTask.user.toString() !== req.user.id) {
        return res.status(401).json({ message: 'Not authorized' });
      }
      return res.status(400).json({ message: 'Task already completed' });
    }

    // Parallel streak window checks
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);
    const yesterdayStart = new Date(todayStart);
    yesterdayStart.setDate(yesterdayStart.getDate() - 1);

    const [user, alreadyCompletedToday, completedYesterday, anyOlderCompleted] = await Promise.all([
      User.findById(req.user.id),
      Task.exists({
        user: req.user.id,
        status: 'completed',
        _id: { $ne: task._id },
        completedAt: { $gte: todayStart, $lt: todayEnd },
      }),
      Task.exists({
        user: req.user.id,
        status: 'completed',
        completedAt: { $gte: yesterdayStart, $lt: todayStart },
      }),
      Task.exists({
        user: req.user.id,
        status: 'completed',
        _id: { $ne: task._id },
        completedAt: { $lt: yesterdayStart },
      }),
    ]);

    if (!alreadyCompletedToday && user) {
      if (completedYesterday || user.currentStreak === 0 || !anyOlderCompleted) {
        user.currentStreak += 1;
      } else {
        user.currentStreak = 1;
      }
      if (user.currentStreak > user.longestStreak) {
        user.longestStreak = user.currentStreak;
      }
      await user.save();
    }

    // Award XP strictly once per task via xpAwarded flag + XPTransaction unique index
    let xpAwardedNow = 0;
    let grantResult = null;
    if (!task.xpAwarded) {
      const potentialXP = task.calculateXP();
      grantResult = await grantXP({
        userId: req.user.id,
        amount: potentialXP,
        sourceType: 'task',
        sourceId: task._id.toString(),
        description: `Completed mission: ${task.title}`,
        metadata: { taskId: task._id, difficulty: task.difficulty, priority: task.priority },
      });

      if (grantResult.awarded) {
        xpAwardedNow = grantResult.amount;
        task.xpEarned = xpAwardedNow;
        task.xpAwarded = true;
        await task.save();
      }
    }

    const [, skillResult, newlyUnlockedBadges] = await Promise.all([
      Activity.create({
        user: req.user.id,
        type: 'task_completed',
        description: `Completed mission: ${task.title}`,
        metadata: { taskId: task._id, xpEarned: xpAwardedNow, difficulty: task.difficulty },
      }),
      xpAwardedNow > 0 ? awardSkillXP(req.user.id, task.category, xpAwardedNow) : Promise.resolve(null),
      checkBadges(req.user.id),
    ]);

    const finalUser = await User.findById(req.user.id).populate('badges');
    const finalProg = (!grantResult || (newlyUnlockedBadges && newlyUnlockedBadges.length > 0))
      ? await syncUserProgression(finalUser)
      : grantResult.progression;

    res.json({
      success: true,
      task,
      xpEarned: xpAwardedNow,
      alreadyAwarded: xpAwardedNow === 0,
      leveledUp: Boolean(grantResult?.progression?.leveledUp || finalProg?.leveledUp),
      rankedUp: Boolean(grantResult?.progression?.rankedUp || finalProg?.rankedUp),
      skillProgress: skillResult?.levelStats || null,
      newlyUnlockedBadges,
      user: formatUserPayload(finalUser),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark task incomplete (preserves xpAwarded=true to prevent XP farming)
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

    task.status = 'incomplete';
    task.completedAt = null;
    await task.save();

    const user = await User.findById(req.user.id).populate('badges');
    if (user) {
      await syncUserProgression(user);
      await user.populate('badges');
    }

    res.json({
      success: true,
      task,
      user: user ? formatUserPayload(user) : null,
    });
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
    })
      .select('selectedDate status xpEarned')
      .lean();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const calendarData = {};
    tasks.forEach(task => {
      const dateKey = task.selectedDate.toISOString().split('T')[0];
      if (!calendarData[dateKey]) {
        calendarData[dateKey] = {
          total: 0,
          completed: 0,
          pending: 0,
          overdue: 0,
          xpEarned: 0,
        };
      }
      calendarData[dateKey].total += 1;
      calendarData[dateKey].xpEarned += task.xpEarned || 0;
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

module.exports = {
  getTasks,
  getTask,
  createTask,
  updateTask,
  reorderTasks,
  deleteTask,
  completeTask,
  markIncomplete,
  getCalendarData,
};
