const mongoose = require('mongoose');

const leaderboardSnapshotSchema = new mongoose.Schema({
  periodType: {
    type: String,
    enum: ['weekly', 'monthly'],
    required: true,
  },
  periodKey: {
    type: String,
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  rankPosition: {
    type: Number,
    required: true,
  },
  rating: {
    type: Number,
    default: 0,
  },
  totalXP: {
    type: Number,
    default: 0,
  },
  tasksCompleted: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

leaderboardSnapshotSchema.index(
  { periodType: 1, periodKey: 1, user: 1 },
  { unique: true }
);

module.exports = mongoose.model('LeaderboardSnapshot', leaderboardSnapshotSchema);
