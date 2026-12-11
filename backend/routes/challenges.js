const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getChallenges,
  getDailyChallenge,
  completeChallenge,
} = require('../controllers/challengeController');

router.get('/', protect, getChallenges);
router.get('/daily', protect, getDailyChallenge);
router.post('/complete', protect, completeChallenge);

module.exports = router;
