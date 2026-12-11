const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getSkills } = require('../controllers/skillController');

router.get('/', protect, getSkills);

module.exports = router;
