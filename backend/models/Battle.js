const mongoose = require('mongoose');

const battleSchema = new mongoose.Schema({
  challenger: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  opponent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  title: {
    type: String,
    default: 'Weekly Productivity Duel',
    trim: true,
    maxlength: 80,
  },
  durationDays: {
    type: Number,
    default: 7,
    min: 1,
    max: 30,
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'completed', 'rejected'],
    default: 'pending',
  },
  winner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  isDraw: {
    type: Boolean,
    default: false,
  },
  bonusXP: {
    type: Number,
    default: 100,
  },
  rewardsClaimed: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

battleSchema.index({ challenger: 1, status: 1 });
battleSchema.index({ opponent: 1, status: 1 });
battleSchema.index({ status: 1, endDate: 1 });

module.exports = mongoose.model('Battle', battleSchema);
