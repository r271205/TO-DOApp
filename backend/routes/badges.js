const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getAllBadges,
  getUserBadges,
  initializeBadges,
} = require('../controllers/badgeController');

router.get('/', protect, getAllBadges);
router.get('/user', protect, getUserBadges);
router.post('/initialize', protect, initializeBadges);

module.exports = router;
