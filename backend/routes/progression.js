const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getProgression, getXPHistory } = require('../controllers/progressionController');

router.get('/', protect, getProgression);
router.get('/history', protect, getXPHistory);

module.exports = router;
