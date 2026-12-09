import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiAward, FiLock } from 'react-icons/fi';
import { badgeService } from '../services/badgeService';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import CircularProgress from '../components/ui/CircularProgress';
import toast from 'react-hot-toast';

const Badges = () => {
  const [badges, setBadges] = useState({ earned: [], locked: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBadges();
  }, []);

  const fetchBadges = async () => {
    try {
      const response = await badgeService.getUserBadges();
      setBadges(response.data.badges);
    } catch (error) {
      toast.error('Failed to fetch badges');
    } finally {
      setLoading(false);
    }
  };

  const getRarityColor = (rarity) => {
    switch (rarity) {
      case 'common':
        return 'from-gray-400 to-gray-500';
      case 'rare':
        return 'from-blue-400 to-blue-500';
      case 'epic':
        return 'from-purple-400 to-purple-500';
      case 'legendary':
        return 'from-yellow-400 to-orange-500';
      default:
        return 'from-gray-400 to-gray-500';
    }
  };

  const getRarityBorder = (rarity) => {
    switch (rarity) {
      case 'common':
        return 'border-gray-400/30';
      case 'rare':
        return 'border-blue-400/30';
      case 'epic':
        return 'border-purple-400/30';
      case 'legendary':
        return 'border-yellow-400/30';
      default:
        return 'border-gray-400/30';
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-48 bg-card rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Badges</h1>
        <Badge variant="default">
          {badges.earned.length} / {badges.earned.length + badges.locked.length} Unlocked
        </Badge>
      </div>

      {/* Progress */}
      <Card className="space-y-4">
        <div className="flex items-center gap-4">
          <CircularProgress
            value={badges.earned.length}
            max={badges.earned.length + badges.locked.length}
            size={120}
            color="#6366F1"
          >
            <div className="text-center">
              <p className="text-2xl font-bold">{badges.earned.length}</p>
              <p className="text-xs text-gray-400">Unlocked</p>
            </div>
          </CircularProgress>
          <div className="flex-1">
            <h2 className="text-xl font-bold">Collection Progress</h2>
            <p className="text-gray-400">
              Keep completing tasks to unlock more badges!
            </p>
          </div>
        </div>
      </Card>

      {/* Earned Badges */}
      {badges.earned.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <FiAward className="w-6 h-6 text-primary" />
            Earned Badges
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {badges.earned.map((badge, index) => (
              <motion.div
                key={badge._id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                className={`p-6 rounded-xl border-2 bg-gradient-to-br ${getRarityColor(badge.rarity)} ${getRarityBorder(badge.rarity)} text-white`}
              >
                <div className="text-5xl mb-4">{badge.icon}</div>
                <h3 className="text-xl font-bold mb-2">{badge.name}</h3>
                <p className="text-sm opacity-90 mb-3">{badge.description}</p>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" size="sm">
                    {badge.rarity}
                  </Badge>
                  {badge.xpReward > 0 && (
                    <span className="text-sm">+{badge.xpReward} XP</span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Locked Badges */}
      {badges.locked.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2 text-gray-400">
            <FiLock className="w-6 h-6" />
            Locked Badges
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {badges.locked.map((badge, index) => (
              <Card
                key={badge._id}
                className="p-6 opacity-60 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-300"
              >
                <div className="text-5xl mb-4">{badge.icon}</div>
                <h3 className="text-xl font-bold mb-2">{badge.name}</h3>
                <p className="text-sm text-gray-400 mb-3">{badge.description}</p>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" size="sm">
                    {badge.rarity}
                  </Badge>
                  {badge.xpReward > 0 && (
                    <span className="text-sm text-gray-400">+{badge.xpReward} XP</span>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {badges.earned.length === 0 && badges.locked.length === 0 && (
        <Card>
          <p className="text-center text-gray-400 py-8">
            No badges available yet. Start completing tasks to earn badges!
          </p>
        </Card>
      )}
    </motion.div>
  );
};

export default Badges;
