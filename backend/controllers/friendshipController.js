const User = require('../models/User');
const Friendship = require('../models/Friendship');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const { formatUserPayload } = require('../utils/awardXP');

// Helper: get accepted friend IDs for a user
const getAcceptedFriendIds = async (userId) => {
  const friendships = await Friendship.find({
    status: 'accepted',
    $or: [{ requester: userId }, { recipient: userId }],
  });
  return friendships.map((f) =>
    f.requester.toString() === userId.toString() ? f.recipient.toString() : f.requester.toString()
  );
};

// @desc    Search users by username or name
// @route   GET /api/friends/search
// @access  Private
const searchUsers = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q || q.length < 2) {
      return res.json({ success: true, users: [] });
    }

    const users = await User.find({
      _id: { $ne: req.user.id },
      'settings.privacy.profileVisibility': { $ne: 'private' },
      $or: [
        { username: { $regex: q, $options: 'i' } },
        { name: { $regex: q, $options: 'i' } },
      ],
    })
      .select('name username avatar currentLevel totalXP currentStreak rank rating productivityScore tasksCompletedCount')
      .limit(20);

    const userIds = users.map((u) => u._id);
    const friendships = await Friendship.find({
      $or: [
        { requester: req.user.id, recipient: { $in: userIds } },
        { recipient: req.user.id, requester: { $in: userIds } },
      ],
    });

    const relMap = new Map();
    friendships.forEach((f) => {
      const otherId = f.requester.toString() === req.user.id.toString()
        ? f.recipient.toString()
        : f.requester.toString();
      if (f.status === 'accepted') {
        relMap.set(otherId, { status: 'accepted', friendshipId: f._id });
      } else if (f.status === 'pending') {
        relMap.set(otherId, {
          status: f.requester.toString() === req.user.id.toString() ? 'pending_sent' : 'pending_received',
          friendshipId: f._id,
        });
      } else {
        relMap.set(otherId, { status: 'none', friendshipId: f._id });
      }
    });

    const results = users.map((u) => {
      const payload = formatUserPayload(u);
      const rel = relMap.get(u._id.toString()) || { status: 'none', friendshipId: null };
      return {
        ...payload,
        relationshipStatus: rel.status,
        friendshipId: rel.friendshipId,
      };
    });

    res.json({ success: true, users: results });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get friends, incoming requests, and outgoing requests
// @route   GET /api/friends
// @access  Private
const getFriends = async (req, res) => {
  try {
    const friendships = await Friendship.find({
      $or: [{ requester: req.user.id }, { recipient: req.user.id }],
    })
      .populate('requester', 'name username avatar bio currentLevel currentXP totalXP currentStreak longestStreak productivityScore tasksCompletedCount rank rating badges settings.privacy')
      .populate('recipient', 'name username avatar bio currentLevel currentXP totalXP currentStreak longestStreak productivityScore tasksCompletedCount rank rating badges settings.privacy');

    const friends = [];
    const incomingRequests = [];
    const outgoingRequests = [];

    friendships.forEach((f) => {
      if (!f.requester || !f.recipient) return;
      const amRequester = f.requester._id.toString() === req.user.id.toString();
      const other = amRequester ? f.recipient : f.requester;

      if (f.status === 'accepted') {
        friends.push({
          friendshipId: f._id,
          ...formatUserPayload(other),
        });
      } else if (f.status === 'pending') {
        const entry = {
          friendshipId: f._id,
          createdAt: f.createdAt,
          user: formatUserPayload(other),
        };
        if (amRequester) {
          outgoingRequests.push(entry);
        } else {
          incomingRequests.push(entry);
        }
      }
    });

    res.json({
      success: true,
      friends,
      incomingRequests,
      outgoingRequests,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Send a friend request
// @route   POST /api/friends/request
// @access  Private
const sendFriendRequest = async (req, res) => {
  try {
    const { recipientId } = req.body;
    if (!recipientId) {
      return res.status(400).json({ message: 'recipientId is required' });
    }
    if (recipientId === req.user.id) {
      return res.status(400).json({ message: 'You cannot add yourself as a friend' });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ message: 'Player not found' });
    }

    const existing = await Friendship.findOne({
      $or: [
        { requester: req.user.id, recipient: recipientId },
        { requester: recipientId, recipient: req.user.id },
      ],
    });

    if (existing) {
      if (existing.status === 'accepted') {
        return res.status(400).json({ message: 'You are already friends' });
      }
      if (existing.status === 'pending') {
        // If the other player already requested us, auto-accept
        if (existing.requester.toString() === recipientId) {
          existing.status = 'accepted';
          await existing.save();
          return res.json({ success: true, message: 'Friend request accepted!', friendship: existing });
        }
        return res.status(400).json({ message: 'Friend request already sent' });
      }
      // Previously rejected -> reset to pending
      existing.requester = req.user.id;
      existing.recipient = recipientId;
      existing.status = 'pending';
      await existing.save();
      return res.status(201).json({ success: true, message: 'Friend request sent', friendship: existing });
    }

    const friendship = await Friendship.create({
      requester: req.user.id,
      recipient: recipientId,
      status: 'pending',
    });

    await Notification.create({
      user: recipientId,
      type: 'system',
      title: 'New Friend Request',
      message: `${req.user.name} wants to connect and compete with you!`,
    });

    res.status(201).json({ success: true, message: 'Friend request sent', friendship });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Accept or reject a friend request
// @route   PUT /api/friends/respond
// @access  Private
const respondToRequest = async (req, res) => {
  try {
    const { friendshipId, action } = req.body;
    if (!friendshipId || !['accept', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'friendshipId and valid action (accept/reject) are required' });
    }

    const friendship = await Friendship.findById(friendshipId);
    if (!friendship) {
      return res.status(404).json({ message: 'Friend request not found' });
    }

    if (friendship.recipient.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'Not authorized to respond to this request' });
    }

    friendship.status = action === 'accept' ? 'accepted' : 'rejected';
    await friendship.save();

    if (action === 'accept') {
      const requesterUser = await User.findById(friendship.requester);
      await Promise.all([
        Activity.create({
          user: req.user.id,
          type: 'friend_added',
          description: `Became rivals & friends with ${requesterUser?.name || 'a player'}`,
        }),
        Activity.create({
          user: friendship.requester,
          type: 'friend_added',
          description: `Became rivals & friends with ${req.user.name}`,
        }),
        Notification.create({
          user: friendship.requester,
          type: 'system',
          title: 'Friend Request Accepted',
          message: `${req.user.name} accepted your friend request!`,
        }),
      ]);
    }

    res.json({ success: true, message: `Friend request ${action}ed`, friendship });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Remove friend or cancel request
// @route   DELETE /api/friends/:friendUserId
// @access  Private
const removeFriend = async (req, res) => {
  try {
    const { friendUserId } = req.params;
    const deleted = await Friendship.findOneAndDelete({
      $or: [
        { requester: req.user.id, recipient: friendUserId },
        { requester: friendUserId, recipient: req.user.id },
      ],
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Friendship not found' });
    }

    res.json({ success: true, message: 'Friend removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    View friend/player profile and comparison (respecting privacy controls)
// @route   GET /api/friends/:friendUserId/profile
// @access  Private
const getFriendProfile = async (req, res) => {
  try {
    const { friendUserId } = req.params;
    const targetUser = await User.findById(friendUserId).populate('badges');
    if (!targetUser) {
      return res.status(404).json({ message: 'Player not found' });
    }

    const isFriend = Boolean(
      await Friendship.exists({
        status: 'accepted',
        $or: [
          { requester: req.user.id, recipient: friendUserId },
          { requester: friendUserId, recipient: req.user.id },
        ],
      })
    );

    const visibility = targetUser.settings?.privacy?.profileVisibility || 'public';
    if (friendUserId !== req.user.id) {
      if (visibility === 'private' || (visibility === 'friends' && !isFriend)) {
        return res.status(403).json({ message: 'This player profile is private' });
      }
    }

    const me = await User.findById(req.user.id).populate('badges');
    const activityVis = targetUser.settings?.privacy?.activityVisibility || 'public';
    const canSeeActivity =
      friendUserId === req.user.id ||
      activityVis === 'public' ||
      (activityVis === 'friends' && isFriend);

    const recentActivities = canSeeActivity
      ? await Activity.find({ user: friendUserId }).sort({ createdAt: -1 }).limit(10)
      : [];

    res.json({
      success: true,
      isFriend,
      friend: formatUserPayload(targetUser),
      me: formatUserPayload(me),
      recentActivities,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get friends activity feed (respecting privacy settings)
// @route   GET /api/friends/feed
// @access  Private
const getFriendsFeed = async (req, res) => {
  try {
    const friendIds = await getAcceptedFriendIds(req.user.id);
    if (friendIds.length === 0) {
      return res.json({ success: true, feed: [] });
    }

    const visibleFriends = await User.find({
      _id: { $in: friendIds },
      'settings.privacy.activityVisibility': { $ne: 'private' },
    }).select('_id');

    const visibleIds = visibleFriends.map((u) => u._id);
    if (visibleIds.length === 0) {
      return res.json({ success: true, feed: [] });
    }

    const activities = await Activity.find({
      user: { $in: visibleIds },
      type: {
        $in: ['task_completed', 'badge_earned', 'level_up', 'rank_up', 'streak_milestone', 'challenge_completed', 'focus_completed'],
      },
    })
      .populate('user', 'name username avatar currentLevel rank')
      .sort({ createdAt: -1 })
      .limit(30);

    res.json({ success: true, feed: activities });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Bump a friend (send competitive nudge with 1-hour anti-spam cooldown)
// @route   POST /api/friends/:friendUserId/bump
// @access  Private
const bumpFriend = async (req, res) => {
  try {
    const { friendUserId } = req.params;
    if (friendUserId === req.user.id) {
      return res.status(400).json({ message: 'Cannot bump yourself' });
    }

    const areFriends = await Friendship.exists({
      status: 'accepted',
      $or: [
        { requester: req.user.id, recipient: friendUserId },
        { requester: friendUserId, recipient: req.user.id },
      ],
    });
    if (!areFriends) {
      return res.status(403).json({ message: 'You can only bump accepted friends' });
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentBump = await Activity.findOne({
      user: req.user.id,
      type: 'bump',
      'metadata.targetUserId': friendUserId,
      createdAt: { $gte: oneHourAgo },
    });

    if (recentBump) {
      const minsLeft = Math.max(1, Math.ceil((recentBump.createdAt.getTime() + 3600000 - Date.now()) / 60000));
      return res.status(429).json({
        message: `Bump cooldown active. Try again in ${minsLeft}m.`,
      });
    }

    const target = await User.findById(friendUserId).select('name');
    if (!target) {
      return res.status(404).json({ message: 'Player not found' });
    }

    await Activity.create({
      user: req.user.id,
      type: 'bump',
      description: `Bumped ${target.name} to stay on top of their daily missions!`,
      metadata: { targetUserId: friendUserId },
    });

    await Notification.create({
      user: friendUserId,
      type: 'bump',
      title: '👊 You Got Bumped!',
      message: `${req.user.name} bumped you — complete a mission to hold your rank!`,
    });

    res.json({ success: true, message: `Bumped ${target.name}!` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  searchUsers,
  getFriends,
  sendFriendRequest,
  respondToRequest,
  removeFriend,
  getFriendProfile,
  getFriendsFeed,
  bumpFriend,
};
