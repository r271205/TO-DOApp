const mongoose = require('mongoose');

const focusSessionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  mode: {
    type: String,
    enum: ['pomodoro', 'shortBreak', 'longBreak', 'custom'],
    default: 'pomodoro',
  },
  durationMinutes: {
    type: Number,
    required: true,
    min: 1,
    max: 240,
  },
  xpEarned: {
    type: Number,
    default: 0,
  },
  taskTitle: {
    type: String,
    default: '',
    trim: true,
  },
  completedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('FocusSession', focusSessionSchema);
