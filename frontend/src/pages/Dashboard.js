import React, { useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiPlus,
  FiCheck,
  FiZap,
  FiCrosshair,
  FiFlag,
  FiAward,
  FiUsers,
  FiCalendar,
  FiPlay,
  FiClock,
  FiCheckCircle,
} from 'react-icons/fi';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { format } from 'date-fns';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { analyticsService } from '../services/analyticsService';
import { challengeService } from '../services/challengeService';
import { taskService } from '../services/taskService';
import { badgeService } from '../services/badgeService';
import { bossService } from '../services/bossService';
import { friendsService } from '../services/friendsService';
import { queryKeys } from '../lib/queryClient';
import { useTaskMutations } from '../hooks/useTaskMutations';
import { FRAME_STYLES, TITLE_LABELS } from '../utils/cosmetics';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import RankBadge from '../components/ui/RankBadge';
import ProgressBar from '../components/ui/ProgressBar';
import CircularProgress from '../components/ui/CircularProgress';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import LevelUpModal from '../components/ui/LevelUpModal';
import TaskForm from '../components/TaskForm';

const DIFFICULTY_XP = { easy: 10, medium: 20, hard: 35, epic: 50 };

const formatCountdown = (targetDate) => {
  if (!targetDate) return '00h 00m';
  const diff = Math.max(0, new Date(targetDate).getTime() - Date.now());
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
};

const Dashboard = () => {
  const qc = useQueryClient();
  const { user, updateUser } = useAuth();
  const userId = user?.id || user?._id;
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [levelUpState, setLevelUpState] = useState({ open: false, level: 1, rank: '', xpEarned: 0, badges: [] });

  const { toggleTaskStatus, isTaskPending } = useTaskMutations({
    onLevelOrBadge: setLevelUpState,
  });

  // Independent progressive queries (no 8-way blocking Promise.all!)
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: queryKeys.stats(userId),
    queryFn: () => analyticsService.getAllStats().then((r) => r.data.stats),
    enabled: Boolean(userId),
    staleTime: 30 * 1000,
  });

  const { data: bossData, isLoading: bossLoading } = useQuery({
    queryKey: queryKeys.bossToday(userId),
    queryFn: () => bossService.getTodayBoss().then((r) => r.data),
    enabled: Boolean(userId),
    staleTime: 45 * 1000,
  });

  // Shared tasks cache with Tasks.js (eliminates duplicate today + pending task fetches)
  const { data: allTasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: queryKeys.tasks(userId, {}),
    queryFn: () => taskService.getTasks().then((r) => r.data.tasks || []),
    enabled: Boolean(userId),
    staleTime: 45 * 1000,
  });

  const { data: challengesData } = useQuery({
    queryKey: queryKeys.challenges(userId),
    queryFn: () => challengeService.getAllChallenges().then((r) => r.data.challenges),
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const { data: weeklyRaw } = useQuery({
    queryKey: queryKeys.weeklyAnalytics(userId),
    queryFn: () => analyticsService.getWeeklyAnalytics().then((r) => r.data.analytics?.dailyData || []),
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const { data: badgesData } = useQuery({
    queryKey: queryKeys.badges(userId),
    queryFn: () => badgeService.getUserBadges().then((r) => r.data.badges),
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
  });

  const { data: friendsFeed = [] } = useQuery({
    queryKey: queryKeys.friendsFeed(userId),
    queryFn: () => friendsService.getFriendsFeed().then((r) => (r.data.feed || []).slice(0, 4)),
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const { todayTasks, upcomingTasks } = useMemo(() => {
    const todayList = [];
    const upcomingList = [];
    for (const t of allTasks) {
      const dateStr = t.selectedDate ? t.selectedDate.slice(0, 10) : '';
      if (dateStr === todayStr) {
        todayList.push(t);
      } else if (dateStr > todayStr && t.status === 'pending') {
        upcomingList.push(t);
      }
    }
    upcomingList.sort((a, b) => (a.selectedDate > b.selectedDate ? 1 : -1));
    return { todayTasks: todayList, upcomingTasks: upcomingList.slice(0, 4) };
  }, [allTasks, todayStr]);

  const weeklyData = useMemo(
    () =>
      (weeklyRaw || []).map((d) => ({
        day: format(new Date(`${d.date}T00:00:00`), 'EEE'),
        completed: d.completed,
        xpEarned: d.xpEarned,
      })),
    [weeklyRaw]
  );

  const recentBadges = useMemo(
    () => (badgesData?.earned || []).slice(-5).reverse(),
    [badgesData]
  );

  const dailyChallenges = challengesData?.daily || [];
  const boss = bossData?.boss || null;
  const bossResetAt = bossData?.resetAt || null;

  const handleStartBoss = useCallback(async () => {
    try {
      const res = await bossService.startBoss();
      qc.setQueryData(queryKeys.bossToday(userId), (prev) => ({ ...(prev || {}), boss: res.data.boss }));
      toast.success('Boss encounter engaged!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to start boss');
    }
  }, [qc, userId]);

  const handleCompleteBoss = useCallback(async () => {
    try {
      const res = await bossService.completeBoss();
      if (res.data.user) updateUser(res.data.user);
      qc.setQueryData(queryKeys.bossToday(userId), (prev) => ({ ...(prev || {}), boss: res.data.boss }));
      confetti({ particleCount: 95, spread: 80, origin: { y: 0.55 } });
      toast.success(`BOSS DEFEATED! +${res.data.xpEarned} XP`);
      setLevelUpState({
        open: true,
        level: res.data.user?.currentLevel || user?.currentLevel,
        rank: res.data.user?.rank || user?.rank,
        xpEarned: res.data.xpEarned,
        badges: res.data.newlyUnlockedBadges || [],
      });
      qc.invalidateQueries({ queryKey: queryKeys.tasksAllPrefix(userId) });
      qc.invalidateQueries({ queryKey: queryKeys.stats(userId) });
      qc.invalidateQueries({ queryKey: queryKeys.badges(userId) });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to defeat boss');
    }
  }, [qc, updateUser, user, userId]);

  const handleClaimChallenge = useCallback(
    async (challengeId) => {
      try {
        const res = await challengeService.completeChallenge({ challengeId });
        if (res.data.user) updateUser(res.data.user);
        confetti({ particleCount: 60, spread: 65, origin: { y: 0.65 } });
        toast.success(`Challenge claimed! +${res.data.xpEarned} XP`);
        if (res.data.leveledUp || res.data.rankedUp || (res.data.newlyUnlockedBadges || []).length > 0) {
          setLevelUpState({
            open: true,
            level: res.data.user?.currentLevel,
            rank: res.data.user?.rank,
            xpEarned: res.data.xpEarned,
            badges: res.data.newlyUnlockedBadges || [],
          });
        }
        qc.invalidateQueries({ queryKey: queryKeys.challenges(userId) });
        qc.invalidateQueries({ queryKey: queryKeys.stats(userId) });
      } catch (err) {
        toast.error(err.response?.data?.message || 'Unable to claim challenge');
      }
    },
    [qc, updateUser, userId]
  );

  const level = stats?.currentLevel || user?.currentLevel || 1;
  const currentXP = stats?.currentXP ?? user?.currentXP ?? 0;
  const xpForNext = stats?.xpForNextLevel || user?.xpForNextLevel || 100;
  const rankName = stats?.rank || user?.rank || 'Bronze';
  const frameClass = FRAME_STYLES[user?.armory?.equippedFrame] || FRAME_STYLES.frame_default;
  const playerTitle = TITLE_LABELS[user?.armory?.equippedTitle] || 'Beginner';

  const bossChecklist = boss?.task?.checklist || [];
  const bossProgress =
    boss?.status === 'defeated'
      ? 100
      : bossChecklist.length > 0
      ? Math.round((bossChecklist.filter((c) => c.completed).length / bossChecklist.length) * 100)
      : boss?.status === 'in_progress'
      ? 50
      : 15;

  const challengeCardColors = [
    'border-cyan-500/30 bg-cyan-500/10 text-accent',
    'border-amber-500/30 bg-amber-500/10 text-warning',
    'border-emerald-500/30 bg-emerald-500/10 text-success',
    'border-purple-500/30 bg-purple-500/10 text-neon-purple',
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Row 1: Featured Hero DAILY BOSS BATTLE + Right-hand DAILY MISSIONS */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {bossLoading && !bossData ? (
          <div className="xl:col-span-8 h-64 bg-card rounded-2xl animate-pulse" />
        ) : (
          <div className="xl:col-span-8 relative overflow-hidden rounded-2xl border border-purple-500/35 bg-gradient-to-br from-[#1B1038] via-[#111421] to-[#0B0D16] p-6 shadow-neon-purple">
            <svg
              viewBox="0 0 800 320"
              className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
              preserveAspectRatio="xMidYMid slice"
            >
              <defs>
                <radialGradient id="bossMoon" cx="62%" cy="35%" r="38%">
                  <stop offset="0%" stopColor="#B45CFF" stopOpacity="0.85" />
                  <stop offset="55%" stopColor="#7C3AED" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#07080D" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect width="800" height="320" fill="url(#bossMoon)" />
              <circle cx="500" cy="115" r="78" fill="#B45CFF" fillOpacity="0.22" />
              <path d="M0 280 L60 280 L60 220 L95 220 L95 280 L140 280 L140 190 L180 190 L180 280 L250 280 L250 235 L310 235 L310 280 L430 280 L430 175 L475 175 L475 280 L560 280 L560 210 L620 210 L620 280 L700 280 L700 195 L745 195 L745 280 L800 280 L800 320 L0 320 Z" fill="#07080D" fillOpacity="0.85" />
            </svg>

            <div className="relative z-10 flex flex-col md:flex-row justify-between gap-6 h-full">
              <div className="flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-label uppercase tracking-widest bg-primary/30 border border-purple-400/40 text-purple-200">
                      {boss ? (boss.status === 'defeated' ? 'Boss Defeated' : 'Daily Boss Battle') : 'Command Center'}
                    </span>
                    {boss && (
                      <Badge variant="warning" size="sm" className="uppercase">
                        {boss.difficulty} • +{boss.bonusXP} Bonus XP
                      </Badge>
                    )}
                  </div>

                  {boss ? (
                    <>
                      <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                        <span className="text-white">{boss.bossName.split(':')[0]}</span>{' '}
                        <span className="gradient-text">
                          {boss.bossName.includes(':') ? boss.bossName.split(':').slice(1).join(':') : ''}
                        </span>
                      </h2>
                      <p className="text-sm font-semibold text-accent mt-1">{boss.missionTitle}</p>
                      <p className="text-xs sm:text-sm text-text-muted mt-2 max-w-lg line-clamp-2">
                        {boss.missionDescription || 'Conquer your highest-impact mission today to claim bonus XP and unlock Boss achievements.'}
                      </p>
                    </>
                  ) : (
                    <>
                      <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                        WELCOME BACK, <span className="gradient-text">PLAYER</span> 👾
                      </h2>
                      <p className="text-sm text-text-muted mt-2 max-w-lg">
                        No Daily Boss selected yet. Designate your most critical mission as today&apos;s Boss Battle for up to +100 Bonus XP!
                      </p>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {!boss ? (
                    <Link to="/boss-battle">
                      <Button icon={FiCrosshair}>Select Daily Boss</Button>
                    </Link>
                  ) : boss.status === 'defeated' ? (
                    <Link to="/boss-battle">
                      <Button variant="success" icon={FiCheckCircle}>Victory Logged</Button>
                    </Link>
                  ) : (
                    <>
                      {boss.status === 'active' && (
                        <Button variant="secondary" icon={FiPlay} onClick={handleStartBoss}>
                          Start Mission
                        </Button>
                      )}
                      <Button icon={FiZap} onClick={handleCompleteBoss}>
                        Defeat Boss (+{boss.bonusXP} XP)
                      </Button>
                    </>
                  )}
                  <Button variant="secondary" icon={FiPlus} onClick={() => setIsTaskModalOpen(true)}>
                    Quick Mission
                  </Button>
                </div>
              </div>

              <div className="w-full md:w-56 rounded-2xl bg-[#0B0D16]/90 border border-white/10 p-4 flex flex-col items-center justify-between text-center space-y-3">
                <div>
                  <p className="text-[10px] font-label uppercase tracking-widest text-text-muted">
                    Boss Progress
                  </p>
                  <p className="text-xs font-bold text-text-main mt-0.5 truncate max-w-[180px]">
                    {boss ? boss.difficulty.toUpperCase() : `LEVEL ${level}`}
                  </p>
                </div>

                <CircularProgress
                  value={boss ? bossProgress : stats?.completionRate || 0}
                  max={100}
                  size={96}
                  strokeWidth={8}
                  color="#9333EA"
                >
                  <span className="text-xl font-stats font-bold">
                    {boss ? `${bossProgress}%` : `${stats?.completionRate || 0}%`}
                  </span>
                </CircularProgress>

                <div className="w-full space-y-1 text-xs border-t border-white/10 pt-2.5">
                  <div className="flex justify-between text-text-muted">
                    <span className="flex items-center gap-1"><FiClock className="w-3 h-3" /> Reset</span>
                    <span className="font-stats font-bold text-text-main">{formatCountdown(bossResetAt)}</span>
                  </div>
                  <div className="flex justify-between text-text-muted">
                    <span>Daily Score</span>
                    <span className="font-stats font-bold text-accent">{stats?.productivityScore || 0}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Right Panel: Daily Missions */}
        <Card className="xl:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-label uppercase tracking-wider text-text-main">
              Daily Missions
            </h2>
            <Link to="/tasks" className="text-xs font-semibold text-neon-purple hover:underline">
              VIEW ALL
            </Link>
          </div>

          {tasksLoading && allTasks.length === 0 ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-surface rounded-xl animate-pulse" />
              ))}
            </div>
          ) : todayTasks.length === 0 ? (
            <div className="text-center py-10 space-y-3">
              <p className="text-sm text-text-muted">No missions scheduled today.</p>
              <Button size="sm" icon={FiPlus} onClick={() => setIsTaskModalOpen(true)}>
                Add Today&apos;s Mission
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {todayTasks.slice(0, 5).map((task) => {
                const isDone = task.status === 'completed';
                const xpReward = task.xpEarned || DIFFICULTY_XP[task.difficulty] || 20;
                const steps = task.checklist || [];
                const pct = isDone
                  ? 100
                  : steps.length > 0
                  ? Math.round((steps.filter((s) => s.completed).length / steps.length) * 100)
                  : 20;
                const pending = isTaskPending(task._id);
                return (
                  <div
                    key={task._id}
                    className={`p-3 rounded-xl border transition-colors flex items-center gap-3 ${
                      isDone
                        ? 'bg-success/10 border-success/30'
                        : 'bg-card-secondary/80 border-white/10 hover:border-primary/40'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => toggleTaskStatus(task)}
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0 transition-transform active:scale-90 ${
                        isDone
                          ? 'bg-success border-success text-white'
                          : 'bg-surface border-white/15 text-text-muted hover:border-primary'
                      }`}
                    >
                      {isDone ? <FiCheck className="w-4 h-4" /> : <FiZap className="w-3.5 h-3.5 text-neon-purple" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-xs font-bold truncate ${isDone ? 'line-through text-text-muted' : ''}`}>
                          {task.title}
                        </p>
                        <span className="text-[11px] font-stats font-bold text-accent flex-shrink-0">
                          +{xpReward} XP
                        </span>
                      </div>
                      <p className="text-[11px] text-text-muted capitalize">
                        {task.category} • {task.difficulty || 'medium'} • {task.priority}
                      </p>
                      <div className="mt-1.5">
                        <ProgressBar value={pct} max={100} size="sm" color={isDone ? 'success' : 'primary'} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Compact 6 Player Statistics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Completed Today', value: stats?.todayCompleted ?? '—', color: 'text-success' },
          { label: 'Pending Missions', value: stats?.pendingTasks ?? '—', color: 'text-warning' },
          { label: 'Total XP', value: stats?.totalXP ?? user?.totalXP ?? 0, color: 'text-neon-purple' },
          { label: 'Current Streak', value: `${stats?.currentStreak ?? user?.currentStreak ?? 0}d`, color: 'text-warning' },
          { label: 'Completion Rate', value: `${stats?.completionRate ?? 0}%`, color: 'text-accent' },
          { label: 'Weekly Rank', value: stats?.weeklyRank ? `#${stats.weeklyRank}` : (statsLoading ? '...' : '—'), color: 'text-primary' },
        ].map((kpi) => (
          <Card key={kpi.label} className="p-4 text-center">
            <p className="text-[11px] text-text-muted uppercase tracking-wider">{kpi.label}</p>
            <p className={`text-2xl font-stats font-bold mt-1 ${kpi.color}`}>{kpi.value}</p>
          </Card>
        ))}
      </div>

      {/* Row 2: Daily Challenges + Player Profile Neon Card */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-label uppercase tracking-wider flex items-center gap-2">
              <FiFlag className="text-accent" /> Daily Challenges
            </h2>
            <Link to="/challenges" className="text-xs font-semibold text-neon-purple hover:underline">
              VIEW ALL
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {dailyChallenges.slice(0, 4).map((ch, idx) => (
              <div
                key={ch.id}
                className="p-4 rounded-xl bg-surface/90 border border-white/10 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2 text-center">
                  <div className={`w-10 h-10 mx-auto rounded-full border flex items-center justify-center ${challengeCardColors[idx % challengeCardColors.length]}`}>
                    <FiZap className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wide">{ch.title}</p>
                  <p className="text-[11px] text-text-muted line-clamp-2">{ch.description}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-[11px] font-stats">
                    <span className="text-text-muted">{ch.progress} / {ch.target}</span>
                    <span className="text-accent font-bold">+{ch.xpReward} XP</span>
                  </div>
                  <ProgressBar value={ch.progress} max={ch.target} size="sm" color={ch.claimed ? 'success' : 'primary'} />
                  {ch.claimed ? (
                    <p className="text-[11px] text-center text-success font-semibold">Claimed</p>
                  ) : ch.eligible ? (
                    <Button size="sm" className="w-full" onClick={() => handleClaimChallenge(ch.id)}>
                      Claim
                    </Button>
                  ) : (
                    <p className="text-[11px] text-center text-text-muted">Active</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="xl:col-span-5 relative overflow-hidden flex flex-col justify-between space-y-4">
          <svg viewBox="0 0 400 120" className="absolute top-6 right-0 w-72 opacity-35 pointer-events-none">
            <path d="M0 70 Q 100 10, 200 60 T 400 40" fill="none" stroke="#9333EA" strokeWidth="2.5" />
            <path d="M0 85 Q 110 30, 210 75 T 400 55" fill="none" stroke="#22D3EE" strokeWidth="1.5" />
          </svg>

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  width={56}
                  height={56}
                  loading="lazy"
                  className={`w-14 h-14 rounded-full object-cover ${frameClass}`}
                />
              ) : (
                <div className={`w-14 h-14 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-xl font-extrabold text-white ${frameClass}`}>
                  {user?.name?.charAt(0)?.toUpperCase() || 'P'}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-extrabold">{user?.name}</h3>
                  <RankBadge rank={rankName} size="sm" />
                </div>
                <p className="text-xs text-neon-purple font-semibold">
                  {playerTitle} • Level {level}
                </p>
              </div>
            </div>
            <Link to="/armory">
              <Button size="sm" variant="secondary">Armory</Button>
            </Link>
          </div>

          <div className="relative z-10 grid grid-cols-4 gap-2 text-center py-2">
            <div>
              <p className="text-lg font-stats font-bold">{stats?.completedTasks || 0}</p>
              <p className="text-[11px] text-text-muted">Completed</p>
            </div>
            <div>
              <p className="text-lg font-stats font-bold">{stats?.totalXP ?? user?.totalXP ?? 0}</p>
              <p className="text-[11px] text-text-muted">Total XP</p>
            </div>
            <div>
              <p className="text-lg font-stats font-bold">{stats?.longestStreak ?? user?.longestStreak ?? 0}d</p>
              <p className="text-[11px] text-text-muted">Best Streak</p>
            </div>
            <div>
              <p className="text-lg font-stats font-bold text-accent">{stats?.rating ?? user?.rating ?? 0}</p>
              <p className="text-[11px] text-text-muted">Rating</p>
            </div>
          </div>

          <div className="relative z-10 space-y-1.5">
            <div className="flex justify-between text-xs font-stats">
              <span className="text-text-muted">Next Level ({level + 1})</span>
              <span className="text-accent font-bold">{currentXP} / {xpForNext} XP</span>
            </div>
            <ProgressBar value={currentXP} max={xpForNext} size="sm" />
          </div>
        </Card>
      </div>

      {/* Row 3: Weekly Performance + Recent Achievements */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-label uppercase tracking-wider">Weekly Performance</h2>
            <Link to="/statistics" className="text-xs font-semibold text-neon-purple hover:underline">
              FULL ANALYTICS
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="day" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#111421', border: '1px solid rgba(147,51,234,0.35)' }} />
                <Bar dataKey="completed" fill="#22C55E" name="Missions" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <ResponsiveContainer width="100%" height={190}>
              <AreaChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="day" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#111421', border: '1px solid rgba(34,211,238,0.35)' }} />
                <Area type="monotone" dataKey="xpEarned" stroke="#9333EA" fill="#9333EA" fillOpacity={0.3} name="XP" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="xl:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-label uppercase tracking-wider flex items-center gap-2">
              <FiAward className="text-warning" /> Recent Achievements
            </h2>
            <Link to="/badges" className="text-xs font-semibold text-neon-purple hover:underline">
              VIEW ALL
            </Link>
          </div>

          {recentBadges.length === 0 ? (
            <p className="text-sm text-text-muted text-center py-10">
              Complete missions and Boss Battles to unlock badges!
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {recentBadges.map((b) => (
                <div
                  key={b._id}
                  className="p-3 rounded-xl bg-surface border border-white/10 hover:border-primary/40 text-center space-y-1.5 transition-colors"
                >
                  <div className="w-11 h-11 mx-auto rounded-xl bg-card-secondary flex items-center justify-center text-2xl">
                    {b.icon}
                  </div>
                  <p className="text-[11px] font-bold uppercase truncate">{b.name}</p>
                  <p className="text-[10px] font-stats text-accent">+{b.xpReward} XP</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Row 4: Friends Activity & Upcoming Missions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-label uppercase tracking-wider flex items-center gap-2">
              <FiUsers className="text-accent" /> Friends Activity
            </h2>
            <Link to="/friends" className="text-xs font-semibold text-neon-purple hover:underline">
              SQUAD
            </Link>
          </div>
          {friendsFeed.length === 0 ? (
            <p className="text-xs text-text-muted py-6 text-center">
              Add friends in the Social Arena to track their progress and bump them!
            </p>
          ) : (
            <div className="space-y-2">
              {friendsFeed.map((act) => (
                <div key={act._id} className="p-3 rounded-xl bg-surface/80 border border-white/5 flex items-center justify-between text-xs">
                  <span>
                    <strong className="text-accent">{act.user?.name}:</strong> {act.description}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-label uppercase tracking-wider flex items-center gap-2">
              <FiCalendar className="text-primary" /> Upcoming Missions
            </h2>
            <Link to="/calendar" className="text-xs font-semibold text-neon-purple hover:underline">
              CALENDAR
            </Link>
          </div>
          {upcomingTasks.length === 0 ? (
            <p className="text-xs text-text-muted py-6 text-center">
              No upcoming scheduled missions.
            </p>
          ) : (
            <div className="space-y-2">
              {upcomingTasks.map((t) => (
                <div key={t._id} className="p-3 rounded-xl bg-surface/80 border border-white/5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold">{t.title}</p>
                    <p className="text-text-muted">
                      {t.selectedDate?.slice(0, 10)} {t.startTime ? `• ${t.startTime}` : ''}
                    </p>
                  </div>
                  <Badge variant="info" size="sm">+{DIFFICULTY_XP[t.difficulty] || 20} XP</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Modal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        title="Deploy Mission"
        size="lg"
      >
        <TaskForm
          selectedDate={todayStr}
          onSuccess={() => {
            setIsTaskModalOpen(false);
            qc.invalidateQueries({ queryKey: queryKeys.tasksAllPrefix(userId) });
            qc.invalidateQueries({ queryKey: queryKeys.stats(userId) });
            toast.success('Mission deployed!');
          }}
          onCancel={() => setIsTaskModalOpen(false)}
        />
      </Modal>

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

export default Dashboard;
