const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getCurrentSeason,
  claimReward,
  getSeasonHistory,
} = require('../controllers/seasonController');

router.get('/current', protect, getCurrentSeason);
router.post('/claim', protect, claimReward);
router.get('/history', protect, getSeasonHistory);

module.exports = router;
