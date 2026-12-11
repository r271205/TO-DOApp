const mongoose = require('mongoose');

const seasonSchema = new mongoose.Schema({
  seasonNumber: {
    type: Number,
    required: true,
    unique: true,
  },
  name: {
    type: String,
    required: true,
  },
  theme: {
    type: String,
    required: true,
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    required: true,
  },
  rewards: [{
    tierLevel: { type: Number, required: true },
    xpRequired: { type: Number, required: true },
    rewardId: { type: String, required: true },
    name: { type: String, required: true },
    type: { type: String, enum: ['badge', 'frame', 'accessory', 'title', 'theme'], required: true },
    rarity: { type: String, enum: ['common', 'rare', 'epic', 'legendary', 'mythic'], default: 'common' },
    icon: { type: String, default: '🎁' },
    description: { type: String, default: '' },
  }],
}, {
  timestamps: true,
});

module.exports = mongoose.model('Season', seasonSchema);
