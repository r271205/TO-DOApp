const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true,
  },
  username: {
    type: String,
    trim: true,
    lowercase: true,
    sparse: true,
    unique: true,
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 6,
    select: false,
  },
  avatar: {
    type: String,
    default: '',
  },
  bio: {
    type: String,
    default: '',
    maxlength: 200,
  },
  currentLevel: {
    type: Number,
    default: 1,
  },
  currentXP: {
    type: Number,
    default: 0,
  },
  totalXP: {
    type: Number,
    default: 0,
  },
  currentStreak: {
    type: Number,
    default: 0,
  },
  longestStreak: {
    type: Number,
    default: 0,
  },
  productivityScore: {
    type: Number,
    default: 0,
  },
  rank: {
    type: String,
    default: 'Bronze',
  },
  rating: {
    type: Number,
    default: 0,
  },
  tasksCompletedCount: {
    type: Number,
    default: 0,
  },
  focusMinutesTotal: {
    type: Number,
    default: 0,
  },
  focusSessionsCount: {
    type: Number,
    default: 0,
  },
  badges: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Badge',
  }],
  unlockedBadges: [{
    badge: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Badge',
    },
    unlockedAt: {
      type: Date,
      default: Date.now,
    },
  }],
  armory: {
    equippedFrame: { type: String, default: 'frame_default' },
    equippedBackground: { type: String, default: 'bg_obsidian' },
    equippedAccessory: { type: String, default: 'acc_none' },
    equippedTitle: { type: String, default: 'title_beginner' },
    equippedTheme: { type: String, default: 'theme_neon_purple' },
    unlockedItems: {
      type: [String],
      default: ['frame_default', 'bg_obsidian', 'acc_none', 'title_beginner', 'theme_neon_purple'],
    },
  },
  settings: {
    darkMode: {
      type: Boolean,
      default: true,
    },
    notifications: {
      type: Boolean,
      default: true,
    },
    reminders: {
      type: Boolean,
      default: true,
    },
    soundEffects: {
      type: Boolean,
      default: true,
    },
    privacy: {
      profileVisibility: {
        type: String,
        enum: ['public', 'friends', 'private'],
        default: 'public',
      },
      activityVisibility: {
        type: String,
        enum: ['public', 'friends', 'private'],
        default: 'public',
      },
      showOnLeaderboard: {
        type: Boolean,
        default: true,
      },
    },
  },
  joinedDate: {
    type: Date,
    default: Date.now,
  },
  lastLogin: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

userSchema.index({ rating: -1, totalXP: -1 });
userSchema.index({ currentStreak: -1, longestStreak: -1 });
userSchema.index({ totalXP: -1, currentLevel: -1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Match password
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
