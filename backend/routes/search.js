const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Task = require('../models/Task');
const User = require('../models/User');
const Badge = require('../models/Badge');

// @desc    Global search across user's missions, players/friends, and achievements
// @route   GET /api/search
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q || q.length < 2) {
      return res.json({ success: true, missions: [], players: [], achievements: [] });
    }

    const regex = new RegExp(q, 'i');
    const [missions, players, achievements] = await Promise.all([
      Task.find({ user: req.user.id, $or: [{ title: regex }, { category: regex }] })
        .select('title status difficulty category selectedDate')
        .sort({ selectedDate: -1 })
        .limit(5),
      User.find({
        _id: { $ne: req.user.id },
        'settings.privacy.profileVisibility': { $ne: 'private' },
        $or: [{ name: regex }, { username: regex }],
      })
        .select('name username avatar currentLevel rank')
        .limit(5),
      Badge.find({ $or: [{ name: regex }, { description: regex }] })
        .select('name icon rarity category xpReward')
        .limit(5),
    ]);

    res.json({ success: true, missions, players, achievements });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
