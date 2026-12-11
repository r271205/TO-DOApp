const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Task = require('../models/Task');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const XPTransaction = require('../models/XPTransaction');
const ChallengeClaim = require('../models/ChallengeClaim');
const FocusSession = require('../models/FocusSession');
const Friendship = require('../models/Friendship');
const LeaderboardSnapshot = require('../models/LeaderboardSnapshot');
const { ensureUsername, syncUserProgression, formatUserPayload } = require('../utils/awardXP');

// Generate Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { name, email, password, username } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide name, email, and password' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    if (username) {
      const cleanUsername = username.toLowerCase().trim().replace(/[^a-z0-9_]/g, '');
      if (cleanUsername.length < 3) {
        return res.status(400).json({ message: 'Username must be at least 3 alphanumeric characters' });
      }
      const usernameTaken = await User.exists({ username: cleanUsername });
      if (usernameTaken) {
        return res.status(400).json({ message: 'Username is already taken' });
      }
    }

    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      password,
      ...(username ? { username: username.toLowerCase().trim().replace(/[^a-z0-9_]/g, '') } : {}),
    });
    await ensureUsername(user);
    await user.save();
    await syncUserProgression(user);

    await Activity.create({
      user: user._id,
      type: 'task_created',
      description: 'Joined the arena and created an account',
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: formatUserPayload(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    user.lastLogin = Date.now();
    await syncUserProgression(user);

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: formatUserPayload(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('badges').lean();
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (!user.username) {
      const fullDoc = await User.findById(req.user.id);
      await syncUserProgression(fullDoc);
      await fullDoc.populate('badges');
      return res.json({
        success: true,
        user: formatUserPayload(fullDoc),
      });
    }

    res.json({
      success: true,
      user: formatUserPayload(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const { name, username, bio, avatar } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (name && name.trim()) user.name = name.trim();
    if (username !== undefined) {
      const cleanUsername = String(username).toLowerCase().trim().replace(/[^a-z0-9_]/g, '');
      if (cleanUsername.length < 3 || cleanUsername.length > 24) {
        return res.status(400).json({ message: 'Username must be 3-24 characters (letters, numbers, underscores)' });
      }
      const taken = await User.exists({ username: cleanUsername, _id: { $ne: user._id } });
      if (taken) {
        return res.status(400).json({ message: 'Username is already taken' });
      }
      user.username = cleanUsername;
    }
    if (bio !== undefined) user.bio = String(bio).slice(0, 200);
    if (avatar !== undefined) user.avatar = String(avatar).trim();

    await user.save();

    res.json({
      success: true,
      user: formatUserPayload(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user settings (notifications + privacy)
// @route   PUT /api/auth/settings
// @access  Private
const updateSettings = async (req, res) => {
  try {
    const { darkMode, notifications, reminders, soundEffects, privacy } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.settings) user.settings = {};
    if (!user.settings.privacy) user.settings.privacy = {};

    if (darkMode !== undefined) user.settings.darkMode = Boolean(darkMode);
    if (notifications !== undefined) user.settings.notifications = Boolean(notifications);
    if (reminders !== undefined) user.settings.reminders = Boolean(reminders);
    if (soundEffects !== undefined) user.settings.soundEffects = Boolean(soundEffects);

    if (privacy && typeof privacy === 'object') {
      const validVis = ['public', 'friends', 'private'];
      if (validVis.includes(privacy.profileVisibility)) {
        user.settings.privacy.profileVisibility = privacy.profileVisibility;
      }
      if (validVis.includes(privacy.activityVisibility)) {
        user.settings.privacy.activityVisibility = privacy.activityVisibility;
      }
      if (privacy.showOnLeaderboard !== undefined) {
        user.settings.privacy.showOnLeaderboard = Boolean(privacy.showOnLeaderboard);
      }
    }

    await user.save();

    res.json({
      success: true,
      settings: user.settings,
      user: formatUserPayload(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete user account
// @route   DELETE /api/auth/account
// @access  Private
const deleteAccount = async (req, res) => {
  try {
    await Promise.all([
      Task.deleteMany({ user: req.user.id }),
      Activity.deleteMany({ user: req.user.id }),
      Notification.deleteMany({ user: req.user.id }),
      XPTransaction.deleteMany({ user: req.user.id }),
      ChallengeClaim.deleteMany({ user: req.user.id }),
      FocusSession.deleteMany({ user: req.user.id }),
      Friendship.deleteMany({ $or: [{ requester: req.user.id }, { recipient: req.user.id }] }),
      LeaderboardSnapshot.deleteMany({ user: req.user.id }),
      User.findByIdAndDelete(req.user.id),
    ]);

    res.json({ success: true, message: 'Account deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  updateSettings,
  deleteAccount,
};
