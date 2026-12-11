const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  searchUsers,
  getFriends,
  sendFriendRequest,
  respondToRequest,
  removeFriend,
  getFriendProfile,
  getFriendsFeed,
  bumpFriend,
} = require('../controllers/friendshipController');

router.get('/', protect, getFriends);
router.get('/search', protect, searchUsers);
router.get('/feed', protect, getFriendsFeed);
router.post('/request', protect, sendFriendRequest);
router.put('/respond', protect, respondToRequest);
router.post('/:friendUserId/bump', protect, bumpFriend);
router.get('/:friendUserId/profile', protect, getFriendProfile);
router.delete('/:friendUserId', protect, removeFriend);

module.exports = router;
