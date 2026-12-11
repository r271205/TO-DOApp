import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { FiAward, FiLock, FiCheckCircle } from 'react-icons/fi';
import { format } from 'date-fns';
import { badgeService } from '../services/badgeService';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import CircularProgress from '../components/ui/CircularProgress';

const RARITY_STYLES = {
  common: {
    card: 'from-slate-500/20 to-slate-700/20 border-slate-400/40',
    glow: '',
  },
  rare: {
    card: 'from-cyan-500/20 to-blue-700/20 border-cyan-400/50',
    glow: 'shadow-neon-cyan',
  },
  epic: {
    card: 'from-purple-500/25 to-violet-800/25 border-purple-400/60',
    glow: 'shadow-neon-purple',
  },
  legendary: {
    card: 'from-amber-400/25 to-orange-700/25 border-amber-400/70',
    glow: 'shadow-[0_0_24px_rgba(245,158,11,0.3)]',
  },
  mythic: {
    card: 'from-rose-500/25 via-purple-600/25 to-cyan-500/25 border-rose-400/70',
    glow: 'shadow-[0_0_28px_rgba(244,63,94,0.35)]',
  },
};

const Badges = () => {
  const { user } = useAuth();
  const userId = user?._id || user?.id;
  const [filterCategory, setFilterCategory] = useState('all');

  const {
    data: badges = { earned: [], locked: [] },
    isLoading: loading,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.badges(userId),
    queryFn: async () => {
      const response = await badgeService.getUserBadges();
      return response.data.badges || { earned: [], locked: [] };
    },
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
  });

  const { earnedFiltered, lockedFiltered, totalCount } = useMemo(() => {
    const filterByCat = (list) =>
      filterCategory === 'all' ? list : list.filter((b) => b.category === filterCategory);
    return {
      earnedFiltered: filterByCat(badges.earned),
      lockedFiltered: filterByCat(badges.locked),
      totalCount: badges.earned.length + badges.locked.length,
    };
  }, [badges, filterCategory]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-48 bg-card rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="p-8 text-center space-y-3">
        <p className="text-danger font-semibold">Failed to load achievements</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold"
        >
          Retry
        </button>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold flex items-center gap-2">
            <FiAward className="text-warning" />
            Achievements & Badges
          </h1>
          <p className="text-sm text-text-muted">
            Unlock badges through real streaks, missions, challenges, and focus sessions.
          </p>
        </div>
        <Badge variant="default" size="lg">
          {badges.earned.length} / {totalCount} Unlocked
        </Badge>
      </div>

      {/* Collection Progress */}
      <Card className="flex flex-col sm:flex-row items-center gap-6">
        <CircularProgress
          value={badges.earned.length}
          max={totalCount || 1}
          size={120}
          color="#8B5CF6"
        >
          <div className="text-center">
            <p className="text-2xl font-extrabold">{badges.earned.length}</p>
            <p className="text-xs text-text-muted">Unlocked</p>
          </div>
        </CircularProgress>
        <div className="flex-1 text-center sm:text-left space-y-2">
          <h2 className="text-xl font-bold">Trophy Case Progress</h2>
          <p className="text-sm text-text-muted">
            Rarities: Common, Rare, Epic, Legendary, and Mythic. Every unlock grants bonus XP!
          </p>
          <div className="flex flex-wrap gap-2 justify-center sm:justify-start pt-1">
            {['all', 'productivity', 'consistency', 'coding', 'fitness', 'learning', 'reading', 'social', 'seasonal'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  filterCategory === cat
                    ? 'bg-primary text-white'
                    : 'bg-surface text-text-muted hover:text-white border border-white/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Earned Badges */}
      {earnedFiltered.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <FiCheckCircle className="w-5 h-5 text-success" />
            Unlocked ({earnedFiltered.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {earnedFiltered.map((badge, index) => {
              const style = RARITY_STYLES[badge.rarity] || RARITY_STYLES.common;
              return (
                <motion.div
                  key={badge._id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4, scale: 1.02 }}
                  transition={{ delay: index * 0.04 }}
                  className={`p-6 rounded-2xl border-2 bg-gradient-to-br ${style.card} ${style.glow} space-y-3`}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-5xl drop-shadow">{badge.icon}</span>
                    <Badge variant="default" size="sm" className="uppercase">
                      {badge.rarity}
                    </Badge>
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold">{badge.name}</h3>
                    <p className="text-xs text-text-muted mt-1">{badge.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                    <span className="text-secondary font-semibold">+{badge.xpReward} XP</span>
                    {badge.unlockedAt && (
                      <span className="text-text-muted">
                        Unlocked {format(new Date(badge.unlockedAt), 'MMM d, yyyy')}
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Locked Badges */}
      {lockedFiltered.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2 text-text-muted">
            <FiLock className="w-5 h-5" />
            Locked ({lockedFiltered.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {lockedFiltered.map((badge) => (
              <Card
                key={badge._id}
                className="p-6 opacity-65 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-300 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <span className="text-5xl">{badge.icon}</span>
                  <Badge variant="secondary" size="sm" className="uppercase">
                    {badge.rarity}
                  </Badge>
                </div>
                <div>
                  <h3 className="text-lg font-bold">{badge.name}</h3>
                  <p className="text-xs text-text-muted mt-1">{badge.description}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs text-text-muted">
                  <span>Reward: +{badge.xpReward} XP</span>
                  <span className="flex items-center gap-1"><FiLock className="w-3 h-3" /> Locked</span>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default Badges;
