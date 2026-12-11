const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getArmory, equipItem } = require('../controllers/armoryController');

router.get('/', protect, getArmory);
router.put('/equip', protect, equipItem);

module.exports = router;
