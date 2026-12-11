const mongoose = require('mongoose');

const xpTransactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  sourceType: {
    type: String,
    enum: ['task', 'challenge', 'badge', 'focus', 'bonus', 'boss', 'season', 'battle', 'skill'],
    required: true,
  },
  sourceId: {
    type: String,
    default: null,
  },
  description: {
    type: String,
    required: true,
  },
  balanceAfter: {
    type: Number,
    default: 0,
  },
  levelAfter: {
    type: Number,
    default: 1,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
}, {
  timestamps: true,
});

// Prevent duplicate XP grants for the same user + sourceType + sourceId
xpTransactionSchema.index(
  { user: 1, sourceType: 1, sourceId: 1 },
  { unique: true, partialFilterExpression: { sourceId: { $type: 'string' } } }
);

module.exports = mongoose.model('XPTransaction', xpTransactionSchema);
