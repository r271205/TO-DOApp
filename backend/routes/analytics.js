const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getDailyAnalytics,
  weeklyAnalytics,
  getMonthlyAnalytics,
  getYearlyAnalytics,
  getHeatmapData,
  getProductivityScore,
  getAllStats,
} = require('../controllers/analyticsController');

router.get('/daily', protect, getDailyAnalytics);
router.get('/weekly', protect, weeklyAnalytics);
router.get('/monthly', protect, getMonthlyAnalytics);
router.get('/yearly', protect, getYearlyAnalytics);
router.get('/heatmap', protect, getHeatmapData);
router.get('/productivity-score', protect, getProductivityScore);
router.get('/stats', protect, getAllStats);

module.exports = router;
