const mongoose = require('mongoose');

const challengeClaimSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  challengeId: {
    type: String,
    required: true,
  },
  periodType: {
    type: String,
    enum: ['daily', 'weekly', 'monthly'],
    required: true,
  },
  periodKey: {
    type: String,
    required: true,
  },
  xpReward: {
    type: Number,
    required: true,
  },
  completedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

challengeClaimSchema.index(
  { user: 1, challengeId: 1, periodKey: 1 },
  { unique: true }
);

module.exports = mongoose.model('ChallengeClaim', challengeClaimSchema);
