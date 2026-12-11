import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FiFlag, FiClock, FiCheckCircle, FiZap } from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { challengeService } from '../services/challengeService';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';
import LevelUpModal from '../components/ui/LevelUpModal';

const Challenges = () => {
  const { user, updateUser } = useAuth();
  const userId = user?._id || user?.id;
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('daily');
  const [claimingId, setClaimingId] = useState(null);
  const [levelUpState, setLevelUpState] = useState({ open: false, level: 1, rank: '', xpEarned: 0, badges: [] });

  const { data: challenges = { daily: [], weekly: [], monthly: [] }, isLoading: loading } = useQuery({
    queryKey: queryKeys.challenges(userId),
    queryFn: async () => {
      const res = await challengeService.getAllChallenges();
      return res.data.challenges || { daily: [], weekly: [], monthly: [] };
    },
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const handleClaim = async (ch) => {
    setClaimingId(ch.id);
    try {
      const res = await challengeService.completeChallenge({ challengeId: ch.id });
      if (res.data.user) updateUser(res.data.user);
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 } });
      toast.success(`Challenge claimed! +${res.data.xpEarned} XP`);
      if (
        res.data.leveledUp ||
        res.data.rankedUp ||
        (res.data.newlyUnlockedBadges || []).length > 0
      ) {
        setLevelUpState({
          open: true,
          level: res.data.user?.currentLevel || user?.currentLevel,
          rank: res.data.user?.rank || user?.rank,
          xpEarned: res.data.xpEarned,
          badges: res.data.newlyUnlockedBadges || [],
        });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.challenges(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.stats(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.badges(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.seasonCurrent(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.xpHistory(userId) });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to claim challenge');
    } finally {
      setClaimingId(null);
    }
  };

  const activeList = challenges[tab] || [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-extrabold flex items-center gap-2">
          <FiFlag className="text-secondary" />
          Arena Challenges
        </h1>
        <p className="text-sm text-text-muted">
          Complete verified daily, weekly, and monthly objectives to earn bonus XP.
        </p>
      </div>

      {/* Period Tabs */}
      <div className="flex gap-2">
        {[
          { id: 'daily', label: 'Daily Challenges' },
          { id: 'weekly', label: 'Weekly Challenges' },
          { id: 'monthly', label: 'Monthly Challenges' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              tab === t.id
                ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-neon-purple'
                : 'bg-card text-text-muted hover:text-white border border-white/10'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-44 bg-card rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeList.map((ch) => (
            <Card
              key={ch.id}
              hover
              className={`space-y-4 ${ch.claimed ? 'border-success/40 bg-success/5' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold">{ch.title}</h3>
                  <p className="text-sm text-text-muted mt-0.5">{ch.description}</p>
                </div>
                <Badge variant="info" size="md">
                  <FiZap className="w-3.5 h-3.5 mr-1" />+{ch.xpReward} XP
                </Badge>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-text-muted">
                  <span>Progress: {ch.progress} / {ch.target}</span>
                  <span className="flex items-center gap-1">
                    <FiClock className="w-3 h-3" />
                    Ends {formatDistanceToNow(new Date(ch.deadline), { addSuffix: true })}
                  </span>
                </div>
                <ProgressBar
                  value={ch.progress}
                  max={ch.target}
                  color={ch.claimed || ch.eligible ? 'success' : 'primary'}
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                {ch.claimed ? (
                  <Badge variant="success" size="md">
                    <FiCheckCircle className="w-3.5 h-3.5 mr-1" /> Reward Claimed
                  </Badge>
                ) : ch.eligible ? (
                  <Button
                    size="sm"
                    loading={claimingId === ch.id}
                    onClick={() => handleClaim(ch)}
                  >
                    Claim +{ch.xpReward} XP
                  </Button>
                ) : (
                  <Badge variant="default" size="sm">In Progress</Badge>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <LevelUpModal
        isOpen={levelUpState.open}
        onClose={() => setLevelUpState((prev) => ({ ...prev, open: false }))}
        level={levelUpState.level}
        rank={levelUpState.rank}
        xpEarned={levelUpState.xpEarned}
        badges={levelUpState.badges}
      />
    </motion.div>
  );
};

export default Challenges;
