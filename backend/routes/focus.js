const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { completeFocusSession, getFocusStats } = require('../controllers/focusController');

router.route('/sessions')
  .get(protect, getFocusStats)
  .post(protect, completeFocusSession);

module.exports = router;
