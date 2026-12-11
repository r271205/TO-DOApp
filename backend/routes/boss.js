const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getTodayBoss,
  selectDailyBoss,
  startDailyBoss,
  completeDailyBoss,
  getBossHistory,
} = require('../controllers/bossController');

router.get('/today', protect, getTodayBoss);
router.post('/select', protect, selectDailyBoss);
router.put('/start', protect, startDailyBoss);
router.put('/complete', protect, completeDailyBoss);
router.get('/history', protect, getBossHistory);

module.exports = router;
