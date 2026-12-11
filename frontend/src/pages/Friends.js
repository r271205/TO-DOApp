import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  FiUsers,
  FiSearch,
  FiUserPlus,
  FiCheck,
  FiX,
  FiTrash2,
  FiActivity,
  FiBarChart2,
  FiZap,
} from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { friendsService } from '../services/friendsService';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Badge from '../components/ui/Badge';
import RankBadge from '../components/ui/RankBadge';
import Modal from '../components/ui/Modal';

const Friends = () => {
  const { user } = useAuth();
  const userId = user?._id || user?.id;
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [compareModal, setCompareModal] = useState({ open: false, data: null, loading: false });

  const { data: friendsData, isLoading: loading } = useQuery({
    queryKey: queryKeys.friends(userId),
    queryFn: () => friendsService.getFriends().then((res) => res.data),
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
  });

  const { data: feed = [] } = useQuery({
    queryKey: queryKeys.friendsFeed(userId),
    queryFn: () => friendsService.getFriendsFeed().then((res) => res.data.feed || []),
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const friends = friendsData?.friends || [];
  const incoming = friendsData?.incomingRequests || [];
  const outgoing = friendsData?.outgoingRequests || [];

  const invalidateSocial = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.friends(userId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.friendsFeed(userId) });
    queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
  };

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await friendsService.searchUsers(trimmed, { signal: controller.signal });
        setSearchResults(res.data.users || []);
      } catch (err) {
        if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
          setSearchResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const handleSendRequest = async (recipientId) => {
    try {
      const res = await friendsService.sendRequest(recipientId);
      toast.success(res.data.message || 'Friend request sent!');
      setSearchResults((prev) =>
        prev.map((u) => (u._id === recipientId ? { ...u, relationshipStatus: 'pending_sent' } : u))
      );
      invalidateSocial();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request');
    }
  };

  const handleRespond = async (friendshipId, action) => {
    try {
      await friendsService.respondToRequest(friendshipId, action);
      toast.success(action === 'accept' ? 'Friend added!' : 'Request declined');
      invalidateSocial();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleRemoveFriend = async (friendUserId) => {
    if (!window.confirm('Remove this friend?')) return;
    try {
      await friendsService.removeFriend(friendUserId);
      toast.success('Friend removed');
      invalidateSocial();
    } catch (_) {
      toast.error('Failed to remove friend');
    }
  };

  const handleBump = async (friendId) => {
    try {
      const res = await friendsService.bumpFriend(friendId);
      toast.success(res.data.message || 'Bumped!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Bump cooldown active');
    }
  };

  const openComparison = async (friendUserId) => {
    setCompareModal({ open: true, data: null, loading: true });
    try {
      const res = await friendsService.getFriendProfile(friendUserId);
      setCompareModal({ open: true, data: res.data, loading: false });
    } catch (err) {
      setCompareModal({ open: false, data: null, loading: false });
      toast.error(err.response?.data?.message || 'Unable to view player profile');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-extrabold flex items-center gap-2">
          <FiUsers className="text-secondary" />
          Friends & Rivals
        </h1>
        <p className="text-sm text-text-muted">
          Connect with players, compare productivity stats, and follow live achievements.
        </p>
      </div>

      {/* Player Search */}
      <Card className="space-y-4">
        <Input
          icon={FiSearch}
          placeholder="Search players by username or name (min 2 characters)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searching && <p className="text-xs text-text-muted">Searching players...</p>}
        {searchResults.length > 0 && (
          <div className="space-y-2">
            {searchResults.map((player) => (
              <div
                key={player._id}
                className="p-3 rounded-xl bg-surface/80 border border-white/10 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center font-bold text-white">
                    {player.name?.charAt(0)?.toUpperCase() || 'P'}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">
                      {player.name} <span className="text-text-muted">@{player.username}</span>
                    </p>
                    <div className="flex items-center gap-2 text-xs text-text-muted">
                      <span>Lvl {player.currentLevel}</span>
                      <span>•</span>
                      <span>{player.totalXP} XP</span>
                      <RankBadge rank={player.rank} size="sm" />
                    </div>
                  </div>
                </div>

                {player.relationshipStatus === 'accepted' ? (
                  <Badge variant="success" size="sm">Friends</Badge>
                ) : player.relationshipStatus === 'pending_sent' ? (
                  <Badge variant="warning" size="sm">Request Sent</Badge>
                ) : player.relationshipStatus === 'pending_received' ? (
                  <Button size="sm" onClick={() => handleRespond(player.friendshipId, 'accept')}>
                    Accept Request
                  </Button>
                ) : (
                  <Button size="sm" icon={FiUserPlus} onClick={() => handleSendRequest(player._id)}>
                    Add Friend
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Incoming Friend Requests */}
      {incoming.length > 0 && (
        <Card className="space-y-3 border-secondary/30">
          <h2 className="text-lg font-bold">Incoming Requests ({incoming.length})</h2>
          <div className="space-y-2">
            {incoming.map((req) => (
              <div
                key={req.friendshipId}
                className="p-3 rounded-xl bg-surface/80 border border-white/10 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center font-bold text-white">
                    {req.user?.name?.charAt(0)?.toUpperCase() || 'P'}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{req.user?.name}</p>
                    <p className="text-xs text-text-muted">
                      @{req.user?.username} • Level {req.user?.currentLevel}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" icon={FiCheck} onClick={() => handleRespond(req.friendshipId, 'accept')}>
                    Accept
                  </Button>
                  <Button size="sm" variant="danger" icon={FiX} onClick={() => handleRespond(req.friendshipId, 'reject')}>
                    Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Friends Roster */}
        <Card className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Your Squad ({friends.length})</h2>
            {outgoing.length > 0 && (
              <Badge variant="default" size="sm">{outgoing.length} pending sent</Badge>
            )}
          </div>

          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 bg-surface rounded-xl animate-pulse" />
              ))}
            </div>
          ) : friends.length === 0 ? (
            <p className="text-sm text-text-muted text-center py-10">
              No friends yet. Search by username above to challenge friends!
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {friends.map((friend) => (
                <div
                  key={friend.id}
                  className="p-4 rounded-xl bg-surface/80 border border-white/10 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center font-bold text-white flex-shrink-0">
                        {friend.name?.charAt(0)?.toUpperCase() || 'P'}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm truncate">{friend.name}</p>
                        <p className="text-xs text-text-muted truncate">@{friend.username}</p>
                      </div>
                    </div>
                    <RankBadge rank={friend.rank} size="sm" />
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs bg-card/70 rounded-lg p-2">
                    <div>
                      <p className="text-text-muted">Lvl</p>
                      <p className="font-bold">{friend.currentLevel}</p>
                    </div>
                    <div>
                      <p className="text-text-muted">XP</p>
                      <p className="font-bold text-secondary">{friend.totalXP}</p>
                    </div>
                    <div>
                      <p className="text-text-muted">Streak</p>
                      <p className="font-bold text-warning">🔥 {friend.currentStreak}</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      className="flex-1"
                      icon={FiBarChart2}
                      onClick={() => openComparison(friend.id)}
                    >
                      Compare
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      icon={FiZap}
                      onClick={() => handleBump(friend.id)}
                    >
                      Bump
                    </Button>
                    <Link to="/battles">
                      <Button size="sm" variant="secondary">1v1</Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={FiTrash2}
                      onClick={() => handleRemoveFriend(friend.id)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Friends Activity Feed */}
        <Card className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <FiActivity className="w-5 h-5 text-primary" />
            Friends Activity Feed
          </h2>
          {feed.length === 0 ? (
            <p className="text-sm text-text-muted text-center py-8">
              Friend milestones, level-ups, and badge unlocks will appear here.
            </p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {feed.map((item) => (
                <div key={item._id} className="p-3 rounded-xl bg-surface/70 border border-white/10 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-secondary">
                      {item.user?.name || 'Player'}
                    </span>
                    <span className="text-text-muted">
                      {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-xs text-text-main">{item.description}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Friend Profile & Side-by-Side Comparison Modal */}
      <Modal
        isOpen={compareModal.open}
        onClose={() => setCompareModal({ open: false, data: null, loading: false })}
        title="Player Comparison"
        size="lg"
      >
        {compareModal.loading || !compareModal.data ? (
          <div className="h-48 bg-surface rounded-xl animate-pulse" />
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="p-4 rounded-xl bg-primary/15 border border-primary/30">
                <p className="text-xs text-text-muted">You</p>
                <p className="font-bold text-lg">{compareModal.data.me.name}</p>
                <div className="mt-1 flex justify-center">
                  <RankBadge rank={compareModal.data.me.rank} size="sm" />
                </div>
              </div>
              <div className="p-4 rounded-xl bg-secondary/15 border border-secondary/30">
                <p className="text-xs text-text-muted">Friend</p>
                <p className="font-bold text-lg">{compareModal.data.friend.name}</p>
                <div className="mt-1 flex justify-center">
                  <RankBadge rank={compareModal.data.friend.rank} size="sm" />
                </div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              {[
                { label: 'Level', a: compareModal.data.me.currentLevel, b: compareModal.data.friend.currentLevel },
                { label: 'Total XP', a: compareModal.data.me.totalXP, b: compareModal.data.friend.totalXP },
                { label: 'Rank Rating', a: compareModal.data.me.rating, b: compareModal.data.friend.rating },
                { label: 'Productivity Score', a: `${compareModal.data.me.productivityScore}%`, b: `${compareModal.data.friend.productivityScore}%` },
                { label: 'Current Streak', a: `${compareModal.data.me.currentStreak}d`, b: `${compareModal.data.friend.currentStreak}d` },
                { label: 'Longest Streak', a: `${compareModal.data.me.longestStreak}d`, b: `${compareModal.data.friend.longestStreak}d` },
                { label: 'Badges Earned', a: compareModal.data.me.badges?.length || 0, b: compareModal.data.friend.badges?.length || 0 },
              ].map((row) => (
                <div key={row.label} className="grid grid-cols-3 items-center p-2.5 rounded-lg bg-surface/70">
                  <span className="font-bold text-primary">{row.a}</span>
                  <span className="text-center text-xs text-text-muted">{row.label}</span>
                  <span className="font-bold text-secondary text-right">{row.b}</span>
                </div>
              ))}
            </div>

            {compareModal.data.friend.badges?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Friend's Achievements
                </p>
                <div className="flex flex-wrap gap-2">
                  {compareModal.data.friend.badges.map((b) => (
                    <Badge key={b._id} variant="default" size="sm">
                      {b.icon} {b.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </motion.div>
  );
};

export default Friends;
