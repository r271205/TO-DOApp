const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    enum: [
      'task_created',
      'task_completed',
      'task_deleted',
      'badge_earned',
      'level_up',
      'streak_milestone',
      'challenge_completed',
      'focus_completed',
      'rank_up',
      'friend_added',
      'boss_defeated',
      'skill_level_up',
      'season_reward',
      'battle_won',
      'bump',
    ],
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
}, {
  timestamps: true,
});

activitySchema.index({ user: 1, createdAt: -1 });
activitySchema.index({ user: 1, type: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
