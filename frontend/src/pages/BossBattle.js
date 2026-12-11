import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FiCrosshair, FiPlay, FiZap, FiClock, FiCheckCircle, FiShield } from 'react-icons/fi';
import { format } from 'date-fns';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { bossService } from '../services/bossService';
import { taskService } from '../services/taskService';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import ProgressBar from '../components/ui/ProgressBar';
import LevelUpModal from '../components/ui/LevelUpModal';

const DIFFICULTIES = [
  { value: 'easy', label: 'Easy (+20 Bonus XP)', xp: 20 },
  { value: 'normal', label: 'Normal (+35 Bonus XP)', xp: 35 },
  { value: 'hard', label: 'Hard (+50 Bonus XP)', xp: 50 },
  { value: 'epic', label: 'Epic (+75 Bonus XP)', xp: 75 },
  { value: 'legendary', label: 'Legendary (+100 Bonus XP)', xp: 100 },
];

const BossBattle = () => {
  const { user, updateUser } = useAuth();
  const userId = user?._id || user?.id;
  const queryClient = useQueryClient();
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [bossName, setBossName] = useState('');
  const [difficulty, setDifficulty] = useState('hard');
  const [bonusXP, setBonusXP] = useState(50);
  const [submitting, setSubmitting] = useState(false);
  const [levelUpState, setLevelUpState] = useState({ open: false, level: 1, rank: '', xpEarned: 0, badges: [] });

  const { data: todayData, isLoading: loadingToday } = useQuery({
    queryKey: queryKeys.bossToday(userId),
    queryFn: async () => {
      const res = await bossService.getTodayBoss();
      return { boss: res.data.boss || null, resetAt: res.data.resetAt || null };
    },
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const { data: historyData } = useQuery({
    queryKey: queryKeys.bossHistory(userId),
    queryFn: async () => {
      const res = await bossService.getHistory();
      return {
        history: res.data.history || [],
        stats: res.data.stats || { total: 0, defeated: 0 },
      };
    },
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
  });

  const { data: allTasks = [] } = useQuery({
    queryKey: queryKeys.tasks(userId, {}),
    queryFn: async () => {
      const res = await taskService.getTasks({});
      return res.data.tasks || [];
    },
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const pendingTasks = useMemo(
    () => allTasks.filter((t) => t.status === 'pending'),
    [allTasks]
  );

  useEffect(() => {
    if (!selectedTaskId && pendingTasks.length > 0) {
      setSelectedTaskId(pendingTasks[0]._id);
    }
  }, [pendingTasks, selectedTaskId]);

  const boss = todayData?.boss || null;
  const resetAt = todayData?.resetAt || null;
  const history = historyData?.history || [];
  const stats = historyData?.stats || { total: 0, defeated: 0 };

  const invalidateBossRelated = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.bossToday(userId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.bossHistory(userId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.tasksAllPrefix(userId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.stats(userId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.badges(userId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.seasonCurrent(userId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.xpHistory(userId) });
  };

  const handleDifficultyChange = (val) => {
    setDifficulty(val);
    const match = DIFFICULTIES.find((d) => d.value === val);
    if (match) setBonusXP(match.xp);
  };

  const handleSelectBoss = async (e) => {
    e.preventDefault();
    if (!selectedTaskId) {
      toast.error('Create a pending mission first!');
      return;
    }
    setSubmitting(true);
    try {
      const res = await bossService.selectBoss({
        taskId: selectedTaskId,
        bossName,
        difficulty,
        bonusXP,
      });
      queryClient.setQueryData(queryKeys.bossToday(userId), (old) => ({
        ...(old || {}),
        boss: res.data.boss,
      }));
      toast.success('Daily Boss Encounter armed!');
      invalidateBossRelated();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to set Daily Boss');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStart = async () => {
    try {
      const res = await bossService.startBoss();
      queryClient.setQueryData(queryKeys.bossToday(userId), (old) => ({
        ...(old || {}),
        boss: res.data.boss,
      }));
      toast.success('Boss encounter started!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to start encounter');
    }
  };

  const handleDefeat = async () => {
    try {
      const res = await bossService.completeBoss();
      if (res.data.user) updateUser(res.data.user);
      queryClient.setQueryData(queryKeys.bossToday(userId), (old) => ({
        ...(old || {}),
        boss: res.data.boss,
      }));
      confetti({ particleCount: 120, spread: 90, origin: { y: 0.55 } });
      toast.success(`BOSS DEFEATED! +${res.data.xpEarned} XP`);
      setLevelUpState({
        open: true,
        level: res.data.user?.currentLevel || user?.currentLevel,
        rank: res.data.user?.rank || user?.rank,
        xpEarned: res.data.xpEarned,
        badges: res.data.newlyUnlockedBadges || [],
      });
      invalidateBossRelated();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to complete boss battle');
    }
  };

  if (loadingToday && !todayData) {
    return <div className="h-72 bg-card rounded-2xl animate-pulse" />;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold flex items-center gap-2">
            <FiCrosshair className="text-primary" /> Daily Boss Battle
          </h1>
          <p className="text-sm text-text-muted">
            Designate one high-priority mission each day as your Boss Encounter for massive bonus XP.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="success" size="lg">Bosses Defeated: {stats.defeated}</Badge>
          {resetAt && (
            <Badge variant="default" size="lg">
              <FiClock className="w-3.5 h-3.5 mr-1" />
              Resets {format(new Date(resetAt), 'h:mm a')}
            </Badge>
          )}
        </div>
      </div>

      {/* Active Boss Encounter */}
      {boss ? (
        <Card className="border-purple-500/40 bg-gradient-to-br from-[#1B1038] via-card to-surface shadow-neon-purple space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant={boss.status === 'defeated' ? 'success' : 'warning'} size="sm" className="uppercase">
                  {boss.status === 'defeated' ? 'Defeated' : boss.status}
                </Badge>
                <Badge variant="info" size="sm" className="uppercase">
                  {boss.difficulty} • +{boss.bonusXP} Bonus XP
                </Badge>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold">{boss.bossName}</h2>
              <p className="text-sm text-accent font-semibold">Objective: {boss.missionTitle}</p>
              {boss.missionDescription && (
                <p className="text-xs text-text-muted max-w-2xl">{boss.missionDescription}</p>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              {boss.status === 'defeated' ? (
                <Badge variant="success" size="lg">
                  <FiCheckCircle className="w-4 h-4 mr-1.5" /> Victory Achieved Today
                </Badge>
              ) : (
                <>
                  {boss.status === 'active' && (
                    <Button variant="secondary" icon={FiPlay} onClick={handleStart}>
                      Start Encounter
                    </Button>
                  )}
                  <Button icon={FiZap} onClick={handleDefeat}>
                    Defeat Boss (+{boss.bonusXP} Bonus XP)
                  </Button>
                </>
              )}
            </div>
          </div>

          <ProgressBar
            value={boss.status === 'defeated' ? 100 : boss.status === 'in_progress' ? 50 : 15}
            max={100}
            showLabel
            label="Boss HP Remaining"
            color={boss.status === 'defeated' ? 'success' : 'primary'}
          />
        </Card>
      ) : (
        <Card className="text-center py-8 border-dashed border-primary/30">
          <FiShield className="w-10 h-10 text-primary mx-auto mb-2" />
          <p className="font-bold">No Daily Boss Selected Yet</p>
          <p className="text-xs text-text-muted mt-1">
            Configure your Boss Mission below to unlock bonus XP rewards today.
          </p>
        </Card>
      )}

      {/* Configure / Select Boss Form */}
      {boss?.status !== 'defeated' && (
        <Card className="space-y-4">
          <h2 className="text-lg font-bold">
            {boss ? 'Reassign Today\'s Boss Mission' : 'Summon Today\'s Daily Boss'}
          </h2>
          {pendingTasks.length === 0 ? (
            <p className="text-sm text-text-muted">
              You have no pending missions. Create a mission in My Missions first, then select it here!
            </p>
          ) : (
            <form onSubmit={handleSelectBoss} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Select Pending Mission"
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                options={pendingTasks.map((t) => ({ value: t._id, label: `${t.title} (${t.category})` }))}
              />
              <Input
                label="Custom Boss Title"
                placeholder="e.g. The Architecture Dragon"
                value={bossName}
                onChange={(e) => setBossName(e.target.value)}
              />
              <Select
                label="Boss Difficulty"
                value={difficulty}
                onChange={(e) => handleDifficultyChange(e.target.value)}
                options={DIFFICULTIES}
              />
              <Input
                label="Bonus XP Reward (configurable)"
                type="number"
                min={10}
                max={250}
                value={bonusXP}
                onChange={(e) => setBonusXP(Number(e.target.value))}
              />
              <div className="md:col-span-2">
                <Button type="submit" loading={submitting} icon={FiCrosshair}>
                  {boss ? 'Update Daily Boss' : 'Arm Daily Boss Battle'}
                </Button>
              </div>
            </form>
          )}
        </Card>
      )}

      {/* Boss Battle History */}
      <Card className="space-y-4">
        <h2 className="text-lg font-bold">Boss Battle History</h2>
        {history.length === 0 ? (
          <p className="text-sm text-text-muted text-center py-6">No past Boss Battles recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {history.map((b) => (
              <div key={b._id} className="p-3.5 rounded-xl bg-surface/80 border border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-sm">{b.bossName}</p>
                  <p className="text-xs text-text-muted">
                    {b.dateKey} • {b.missionTitle} ({b.difficulty})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="info" size="sm">+{b.bonusXP} XP</Badge>
                  <Badge
                    variant={b.status === 'defeated' ? 'success' : b.status === 'expired' ? 'danger' : 'warning'}
                    size="sm"
                  >
                    {b.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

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

export default BossBattle;
