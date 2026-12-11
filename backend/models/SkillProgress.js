const mongoose = require('mongoose');

const skillProgressSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  skillId: {
    type: String,
    enum: ['coding', 'fitness', 'learning', 'reading', 'personal'],
    required: true,
  },
  xp: {
    type: Number,
    default: 0,
    min: 0,
  },
  level: {
    type: Number,
    default: 1,
    min: 1,
  },
  completedMissions: {
    type: Number,
    default: 0,
    min: 0,
  },
  unlockedNodes: {
    type: [String],
    default: [],
  },
}, {
  timestamps: true,
});

skillProgressSchema.index({ user: 1, skillId: 1 }, { unique: true });

module.exports = mongoose.model('SkillProgress', skillProgressSchema);
