import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FiStar, FiLock, FiCheckCircle, FiClock } from 'react-icons/fi';
import { format, formatDistanceToNow } from 'date-fns';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { seasonService } from '../services/seasonService';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';

const SeasonPass = () => {
  const { user, updateUser } = useAuth();
  const userId = user?._id || user?.id;
  const queryClient = useQueryClient();
  const [claimingTier, setClaimingTier] = useState(null);

  const { data: currentData, isLoading: loading } = useQuery({
    queryKey: queryKeys.seasonCurrent(userId),
    queryFn: async () => {
      const res = await seasonService.getCurrentSeason();
      return res.data;
    },
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
  });

  const { data: history = [] } = useQuery({
    queryKey: queryKeys.seasonHistory(userId),
    queryFn: async () => {
      const res = await seasonService.getHistory();
      return res.data.history || [];
    },
    enabled: Boolean(userId),
    staleTime: 5 * 60 * 1000,
  });

  const season = currentData?.season || null;
  const progress = currentData?.progress || null;
  const tiers = currentData?.tiers || [];

  const handleClaim = async (tierLevel) => {
    setClaimingTier(tierLevel);
    try {
      const res = await seasonService.claimReward(tierLevel);
      if (res.data.user) updateUser(res.data.user);
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 } });
      toast.success(res.data.message || 'Season reward unlocked in Armory!');
      queryClient.invalidateQueries({ queryKey: queryKeys.seasonCurrent(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.seasonHistory(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.armory(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.badges(userId) });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to claim reward');
    } finally {
      setClaimingTier(null);
    }
  };

  if (loading) {
    return <div className="h-80 bg-card rounded-2xl animate-pulse" />;
  }

  const maxXP = tiers.length > 0 ? tiers[tiers.length - 1].xpRequired : 3000;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Season Banner */}
      {season && (
        <Card className="bg-gradient-to-r from-purple-900/40 via-card to-cyan-900/30 border-purple-500/40 shadow-neon-purple space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="info" size="sm">30-DAY PRODUCTIVITY PASS</Badge>
                <Badge variant="default" size="sm">Free Track • Cosmetic Rewards Only</Badge>
              </div>
              <h1 className="text-3xl font-extrabold flex items-center gap-2">
                <FiStar className="text-warning" /> {season.name}
              </h1>
              <p className="text-sm text-text-muted mt-1">{season.theme}</p>
            </div>

            <div className="text-left md:text-right space-y-1">
              <p className="text-xs text-text-muted flex items-center md:justify-end gap-1">
                <FiClock className="w-3.5 h-3.5 text-accent" />
                Ends {formatDistanceToNow(new Date(season.endDate), { addSuffix: true })}
              </p>
              <p className="text-xs text-text-muted">
                {format(new Date(season.startDate), 'MMM d')} – {format(new Date(season.endDate), 'MMM d, yyyy')}
              </p>
              <p className="text-lg font-stats font-bold text-neon-purple">
                Season Level {progress?.seasonLevel || 1} • {progress?.seasonXP || 0} XP
              </p>
            </div>
          </div>

          <ProgressBar
            value={progress?.seasonXP || 0}
            max={maxXP}
            showLabel
            label="Season Progression Track"
          />
        </Card>
      )}

      {/* Battle Pass Reward Track */}
      <div className="space-y-3">
        <h2 className="text-xl font-bold">Season Reward Track</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {tiers.map((tier) => (
            <Card
              key={tier.tierLevel}
              hover
              className={`flex flex-col justify-between space-y-4 ${
                tier.claimed
                  ? 'border-success/40 bg-success/5'
                  : tier.unlocked
                  ? 'border-primary/60 shadow-neon-purple-sm'
                  : 'opacity-70'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-label uppercase tracking-wider text-accent">
                    Tier {tier.tierLevel}
                  </span>
                  <Badge variant="default" size="sm" className="uppercase">
                    {tier.rarity}
                  </Badge>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <div className="w-12 h-12 rounded-xl bg-surface border border-white/10 flex items-center justify-center text-2xl">
                    {tier.icon}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm">{tier.name}</h3>
                    <p className="text-[11px] text-text-muted capitalize">{tier.type}</p>
                  </div>
                </div>
                <p className="text-xs text-text-muted">{tier.description}</p>
              </div>

              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="flex justify-between text-xs font-stats">
                  <span className="text-text-muted">Requirement</span>
                  <span className="font-bold">{tier.xpRequired} Season XP</span>
                </div>

                {tier.claimed ? (
                  <Badge variant="success" size="md" className="w-full justify-center">
                    <FiCheckCircle className="w-3.5 h-3.5 mr-1" /> Claimed in Armory
                  </Badge>
                ) : tier.unlocked ? (
                  <Button
                    size="sm"
                    className="w-full"
                    loading={claimingTier === tier.tierLevel}
                    onClick={() => handleClaim(tier.tierLevel)}
                  >
                    Claim Reward
                  </Button>
                ) : (
                  <div className="flex items-center justify-center gap-1.5 text-xs text-text-muted py-1.5 bg-surface rounded-lg">
                    <FiLock className="w-3.5 h-3.5" />
                    <span>{Math.max(0, tier.xpRequired - (progress?.seasonXP || 0))} XP needed</span>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Season History */}
      {history.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-lg font-bold">Season History</h2>
          <div className="space-y-2">
            {history.map((h) => (
              <div key={h.seasonNumber} className="p-3 rounded-xl bg-surface/80 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-sm">{h.name}</p>
                  <p className="text-text-muted">{h.theme}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span>Lvl {h.seasonLevel}</span>
                  <span className="text-accent font-bold">{h.seasonXP} XP</span>
                  <Badge variant="info" size="sm">{h.claimedCount}/{h.totalTiers} rewards</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </motion.div>
  );
};

export default SeasonPass;
