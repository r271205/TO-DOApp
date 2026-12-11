import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  FiUser,
  FiMail,
  FiAward,
  FiTrendingUp,
  FiEdit2,
  FiCamera,
  FiCheckCircle,
  FiZap,
  FiActivity,
} from 'react-icons/fi';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';
import api from '../services/api';
import { progressionService } from '../services/progressionService';
import { activityService } from '../services/activityService';
import { badgeService } from '../services/badgeService';
import { analyticsService } from '../services/analyticsService';
import { FRAME_STYLES, BACKGROUND_STYLES, TITLE_LABELS, ACCESSORY_ICONS } from '../utils/cosmetics';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import RankBadge from '../components/ui/RankBadge';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import ProgressBar from '../components/ui/ProgressBar';
import CircularProgress from '../components/ui/CircularProgress';

const AVATAR_PRESETS = [
  'https://api.dicebear.com/7.x/bottts/svg?seed=Cyber1',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Cyber2',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Vanguard',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Phantom',
];

const Profile = () => {
  const { user, updateUser } = useAuth();
  const userId = user?._id || user?.id;
  const [showEditModal, setShowEditModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    username: user?.username || '',
    bio: user?.bio || '',
    avatar: user?.avatar || '',
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        username: user.username || '',
        bio: user.bio || '',
        avatar: user.avatar || '',
      });
    }
  }, [user, showEditModal]);

  const { data: progression = null } = useQuery({
    queryKey: queryKeys.progression(userId),
    queryFn: () => progressionService.getProgression().then((r) => r.data),
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
  });

  const { data: xpHistory = [] } = useQuery({
    queryKey: queryKeys.xpHistory(userId),
    queryFn: () => progressionService.getHistory({ limit: 8 }).then((r) => r.data.transactions || []),
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const { data: activities = [] } = useQuery({
    queryKey: queryKeys.activities(userId),
    queryFn: () => activityService.getActivities({ limit: 8 }).then((r) => r.data.activities || []),
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const { data: badgesData } = useQuery({
    queryKey: queryKeys.badges(userId),
    queryFn: () => badgeService.getUserBadges().then((r) => r.data.badges || { earned: [], locked: [] }),
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
  });

  const { data: monthlyPerf = null } = useQuery({
    queryKey: queryKeys.analyticsPeriod(userId, 'monthly'),
    queryFn: () => analyticsService.getMonthlyAnalytics().then((r) => r.data.analytics || null),
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const earnedBadges = badgesData?.earned || [];

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.put('/api/auth/profile', formData);
      updateUser(res.data.user);
      toast.success('Player profile updated!');
      setShowEditModal(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const xpMax = user?.xpForNextLevel || (user?.currentLevel || 1) * 100;
  const rankInfo = progression?.rankInfo || user?.rankInfo;
  const tiers = progression?.tiers || [];
  const frameClass = FRAME_STYLES[user?.armory?.equippedFrame] || FRAME_STYLES.frame_default;
  const bgClass = BACKGROUND_STYLES[user?.armory?.equippedBackground] || BACKGROUND_STYLES.bg_obsidian;
  const equippedTitle = TITLE_LABELS[user?.armory?.equippedTitle] || 'Beginner';
  const accIcon = ACCESSORY_ICONS[user?.armory?.equippedAccessory] || '';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <h1 className="text-3xl font-extrabold">Player Profile</h1>

      {/* Gaming Player Banner */}
      <Card className={`bg-gradient-to-r ${bgClass} border-primary/35 shadow-neon-purple`}>
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative">
            <div className={`w-28 h-28 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-4xl font-extrabold text-white overflow-hidden ${frameClass}`}>
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} width={112} height={112} loading="lazy" className="w-full h-full object-cover" />
              ) : (
                user?.name?.charAt(0)?.toUpperCase() || 'P'
              )}
            </div>
            {accIcon && <span className="absolute -top-2 -right-2 text-2xl">{accIcon}</span>}
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="absolute -bottom-1 -right-1 p-2 bg-card rounded-full border border-white/15 hover:bg-primary/20 transition-colors"
              aria-label="Edit avatar"
            >
              <FiCamera className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <h2 className="text-2xl font-extrabold">{user?.name}</h2>
              <RankBadge rank={user?.rank || 'Bronze'} size="md" />
            </div>
            <p className="text-sm text-neon-purple font-semibold">
              {equippedTitle} • @{user?.username || 'player'}
            </p>
            <p className="text-xs text-text-muted flex items-center justify-center sm:justify-start gap-1.5">
              <FiMail className="w-3.5 h-3.5" /> {user?.email}
            </p>
            {user?.bio && <p className="text-sm text-text-main pt-1">{user.bio}</p>}
            <div className="flex flex-wrap gap-2 pt-2 justify-center sm:justify-start">
              <Badge variant="default">Level {user?.currentLevel || 1}</Badge>
              <Badge variant="warning">🔥 {user?.currentStreak || 0} day streak</Badge>
              <Badge variant="info">Rating: {user?.rating || 0}</Badge>
            </div>
          </div>

          <Button icon={FiEdit2} onClick={() => setShowEditModal(true)}>
            Customize Profile
          </Button>
        </div>
      </Card>

      {/* Core Player Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="text-center p-4 space-y-1">
          <FiUser className="w-6 h-6 mx-auto text-primary" />
          <p className="text-2xl font-extrabold">{user?.currentLevel || 1}</p>
          <p className="text-text-muted text-xs">Player Level</p>
        </Card>
        <Card className="text-center p-4 space-y-1">
          <FiZap className="w-6 h-6 mx-auto text-secondary" />
          <p className="text-2xl font-extrabold">{user?.totalXP || 0}</p>
          <p className="text-text-muted text-xs">Total XP</p>
        </Card>
        <Card className="text-center p-4 space-y-1">
          <FiCheckCircle className="w-6 h-6 mx-auto text-success" />
          <p className="text-2xl font-extrabold">{user?.tasksCompletedCount || 0}</p>
          <p className="text-text-muted text-xs">Missions Done</p>
        </Card>
        <Card className="text-center p-4 space-y-1">
          <FiTrendingUp className="w-6 h-6 mx-auto text-warning" />
          <p className="text-2xl font-extrabold">{user?.longestStreak || 0}d</p>
          <p className="text-text-muted text-xs">Longest Streak</p>
        </Card>
        <Card className="text-center p-4 space-y-1 col-span-2 lg:col-span-1">
          <FiAward className="w-6 h-6 mx-auto text-primary" />
          <p className="text-2xl font-extrabold">{user?.productivityScore || 0}%</p>
          <p className="text-text-muted text-xs">Productivity</p>
        </Card>
      </div>

      {/* Level Progress & Rank Tier Ladder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <h2 className="text-lg font-bold">Level Progression</h2>
          <div className="flex items-center gap-6">
            <CircularProgress value={user?.currentXP || 0} max={xpMax} size={130} color="#8B5CF6">
              <div className="text-center">
                <p className="text-xl font-extrabold">{user?.currentXP || 0}</p>
                <p className="text-[11px] text-text-muted">/ {xpMax} XP</p>
              </div>
            </CircularProgress>
            <div className="flex-1 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-text-muted">Current Level</span>
                <span className="font-bold">Level {user?.currentLevel || 1}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">XP to Next Level</span>
                <span className="font-bold text-secondary">
                  {Math.max(0, xpMax - (user?.currentXP || 0))} XP
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Member Since</span>
                <span className="font-medium">
                  {user?.joinedDate ? format(new Date(user.joinedDate), 'MMM d, yyyy') : 'N/A'}
                </span>
              </div>
              {monthlyPerf && (
                <div className="flex justify-between">
                  <span className="text-text-muted">This Month</span>
                  <span className="font-bold text-success">
                    {monthlyPerf.completed}/{monthlyPerf.total} ({monthlyPerf.completionRate}%)
                  </span>
                </div>
              )}
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Rank Tier Progression</h2>
            <RankBadge rank={user?.rank || 'Bronze'} size="sm" />
          </div>
          {rankInfo && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-text-muted">
                <span>Rating: <strong className="text-text-main">{rankInfo.rating}</strong></span>
                <span>
                  {rankInfo.nextRank
                    ? `${rankInfo.ratingToNextRank} rating to ${rankInfo.nextRank.name}`
                    : 'Peak Legend Rank'}
                </span>
              </div>
              <ProgressBar value={rankInfo.progressPercent} max={100} color="secondary" size="sm" />
            </div>
          )}
          <div className="grid grid-cols-4 gap-2 pt-2">
            {tiers.map((tier) => {
              const unlocked = (rankInfo?.rating || 0) >= tier.minRating;
              return (
                <div
                  key={tier.id}
                  className={`p-2 rounded-lg border text-center text-xs ${
                    unlocked
                      ? 'bg-surface border-primary/40'
                      : 'bg-surface/40 border-white/5 opacity-45'
                  }`}
                >
                  <p className="text-lg">{tier.icon}</p>
                  <p className="font-semibold truncate">{tier.name}</p>
                  <p className="text-[10px] text-text-muted">{tier.minRating}+</p>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Achievement Showcase */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Achievement Collection ({earnedBadges.length})</h2>
        </div>
        {earnedBadges.length === 0 ? (
          <p className="text-sm text-text-muted">No achievements unlocked yet.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {earnedBadges.map((b) => (
              <div
                key={b._id}
                className="px-3.5 py-2 rounded-xl bg-surface/80 border border-primary/30 flex items-center gap-2"
              >
                <span className="text-2xl">{b.icon}</span>
                <div>
                  <p className="text-xs font-bold">{b.name}</p>
                  <p className="text-[10px] text-text-muted capitalize">{b.rarity}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* XP History & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <FiZap className="text-secondary" /> XP Earning History
          </h2>
          {xpHistory.length === 0 ? (
            <p className="text-sm text-text-muted py-4">Complete missions or challenges to see XP history.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {xpHistory.map((tx) => (
                <div key={tx._id} className="p-2.5 rounded-lg bg-surface/70 flex items-center justify-between text-xs">
                  <div className="min-w-0 pr-2">
                    <p className="font-semibold truncate">{tx.description}</p>
                    <p className="text-text-muted">{format(new Date(tx.createdAt), 'MMM d, h:mm a')}</p>
                  </div>
                  <Badge variant="success" size="sm">+{tx.amount} XP</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <FiActivity className="text-primary" /> Recent Activity
          </h2>
          {activities.length === 0 ? (
            <p className="text-sm text-text-muted py-4">No recent activity logged yet.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {activities.map((a) => (
                <div key={a._id} className="p-2.5 rounded-lg bg-surface/70 flex items-center justify-between text-xs">
                  <p className="font-medium truncate pr-2">{a.description}</p>
                  <span className="text-text-muted flex-shrink-0">
                    {format(new Date(a.createdAt), 'MMM d')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Edit Profile Modal */}
      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Customize Player Profile">
        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <Input
            label="Display Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
          <Input
            label="Username"
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            placeholder="player_tag"
            required
          />
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Bio</label>
            <textarea
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              rows={3}
              maxLength={200}
              className="w-full px-4 py-2.5 bg-card border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Your player motto..."
            />
          </div>
          <Input
            label="Avatar URL"
            value={formData.avatar}
            onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
            placeholder="https://example.com/avatar.jpg"
          />
          <div>
            <p className="text-xs text-text-muted mb-2">Or choose a quick preset avatar:</p>
            <div className="flex gap-2">
              {AVATAR_PRESETS.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setFormData({ ...formData, avatar: url })}
                  className={`w-12 h-12 rounded-xl overflow-hidden border-2 ${
                    formData.avatar === url ? 'border-primary' : 'border-white/10'
                  }`}
                >
                  <img src={url} alt="preset" width={48} height={48} loading="lazy" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="submit" className="flex-1" loading={loading}>
              Save Profile
            </Button>
            <Button type="button" variant="secondary" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
};

export default Profile;
