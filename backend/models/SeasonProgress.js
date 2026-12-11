const mongoose = require('mongoose');

const seasonProgressSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  seasonNumber: {
    type: Number,
    required: true,
  },
  seasonXP: {
    type: Number,
    default: 0,
    min: 0,
  },
  seasonLevel: {
    type: Number,
    default: 1,
    min: 1,
  },
  claimedTiers: {
    type: [Number],
    default: [],
  },
}, {
  timestamps: true,
});

seasonProgressSchema.index({ user: 1, seasonNumber: 1 }, { unique: true });

module.exports = mongoose.model('SeasonProgress', seasonProgressSchema);
