const mongoose = require('mongoose');

const badgeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
  },
  description: {
    type: String,
    required: true,
  },
  icon: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    enum: ['streak', 'completion', 'special', 'category', 'consistency', 'productivity', 'coding', 'fitness', 'learning', 'reading', 'social', 'seasonal'],
    default: 'completion',
  },
  requirement: {
    type: String,
    required: true,
  },
  requirementValue: {
    type: Number,
    required: true,
  },
  rarity: {
    type: String,
    enum: ['common', 'rare', 'epic', 'legendary', 'mythic'],
    default: 'common',
  },
  xpReward: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Badge', badgeSchema);
