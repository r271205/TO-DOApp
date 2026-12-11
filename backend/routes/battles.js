const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getBattles, inviteBattle, respondBattle } = require('../controllers/battleController');

router.get('/', protect, getBattles);
router.post('/invite', protect, inviteBattle);
router.put('/:id/respond', protect, respondBattle);

module.exports = router;
