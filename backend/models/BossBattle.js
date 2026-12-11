const mongoose = require('mongoose');

const bossBattleSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  dateKey: {
    type: String, // YYYY-MM-DD
    required: true,
  },
  task: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: true,
  },
  bossName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80,
  },
  missionTitle: {
    type: String,
    required: true,
    trim: true,
  },
  missionDescription: {
    type: String,
    default: '',
  },
  difficulty: {
    type: String,
    enum: ['easy', 'normal', 'hard', 'epic', 'legendary'],
    default: 'hard',
  },
  bonusXP: {
    type: Number,
    required: true,
    min: 5,
    max: 500,
  },
  status: {
    type: String,
    enum: ['active', 'in_progress', 'defeated', 'expired'],
    default: 'active',
  },
  startedAt: {
    type: Date,
    default: null,
  },
  defeatedAt: {
    type: Date,
    default: null,
  },
  bonusAwarded: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

// Strictly one active daily boss per user per day
bossBattleSchema.index({ user: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.model('BossBattle', bossBattleSchema);
