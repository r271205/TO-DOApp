const mongoose = require('mongoose');
const { getTaskXP } = require('../utils/progression');

const taskSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    required: [true, 'Please provide a title'],
    trim: true,
  },
  description: {
    type: String,
    default: '',
  },
  selectedDate: {
    type: Date,
    required: true,
  },
  startTime: {
    type: String,
    default: '',
  },
  endTime: {
    type: String,
    default: '',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium',
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard', 'epic'],
    default: 'medium',
  },
  order: {
    type: Number,
    default: 0,
  },
  category: {
    type: String,
    default: 'personal',
  },
  checklist: [{
    text: String,
    completed: {
      type: Boolean,
      default: false,
    },
  }],
  tags: [{
    type: String,
  }],
  estimatedTime: {
    type: Number,
    default: 0, // in minutes
  },
  reminder: {
    type: Date,
    default: null,
  },
  repeat: {
    type: String,
    enum: ['none', 'daily', 'weekly', 'monthly', 'custom'],
    default: 'none',
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'incomplete'],
    default: 'pending',
  },
  notes: {
    type: String,
    default: '',
  },
  attachments: [{
    filename: String,
    url: String,
    mimetype: String,
  }],
  completedAt: {
    type: Date,
    default: null,
  },
  xpEarned: {
    type: Number,
    default: 0,
  },
  xpAwarded: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

// Compound indexes for fast per-user mission, calendar, and analytics queries
taskSchema.index({ user: 1, order: 1, selectedDate: -1, createdAt: -1 });
taskSchema.index({ user: 1, status: 1, selectedDate: 1 });
taskSchema.index({ user: 1, status: 1, completedAt: -1 });

// Calculate checklist progress
taskSchema.virtual('checklistProgress').get(function() {
  if (this.checklist.length === 0) return 0;
  const completed = this.checklist.filter(item => item.completed).length;
  return Math.round((completed / this.checklist.length) * 100);
});

// Calculate XP based on task difficulty (with priority fallback for legacy tasks)
taskSchema.methods.calculateXP = function() {
  return getTaskXP(this);
};

module.exports = mongoose.model('Task', taskSchema);
