import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FiPlay, FiPause, FiRotateCcw, FiVolume2, FiVolumeX, FiZap, FiClock } from 'react-icons/fi';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import { focusService } from '../services/focusService';
import { queryKeys } from '../lib/queryClient';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Input from '../components/ui/Input';
import CircularProgress from '../components/ui/CircularProgress';
import LevelUpModal from '../components/ui/LevelUpModal';

const DEFAULT_FOCUS_STATS = {
  todaySessions: 0,
  todayMinutes: 0,
  todayXP: 0,
  totalSessions: 0,
  totalMinutes: 0,
  totalFocusXP: 0,
};

const FocusMode = () => {
  const { user, updateUser } = useAuth();
  const userId = user?._id || user?.id;
  const queryClient = useQueryClient();
  const [isRunning, setIsRunning] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(45);
  const [mode, setMode] = useState('pomodoro');
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [taskTitle, setTaskTitle] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [ambientOn, setAmbientOn] = useState(false);
  const audioCtxRef = useRef(null);
  const ambientGainRef = useRef(null);
  const [levelUpState, setLevelUpState] = useState({ open: false, level: 1, rank: '', xpEarned: 0, badges: [] });
  const audioRef = useRef(null);
  const completedHandledRef = useRef(false);

  const modes = useMemo(() => ({
    pomodoro: { duration: 25 * 60, label: 'Focus (25m)', color: '#8B5CF6' },
    shortBreak: { duration: 5 * 60, label: 'Short Break (5m)', color: '#22C55E' },
    longBreak: { duration: 15 * 60, label: 'Long Break (15m)', color: '#06B6D4' },
    custom: { duration: Math.max(1, customMinutes) * 60, label: 'Custom Timer', color: '#F59E0B' },
  }), [customMinutes]);

  const { data: focusData } = useQuery({
    queryKey: queryKeys.focusStats(userId),
    queryFn: async () => {
      const res = await focusService.getStats();
      return {
        sessions: res.data.sessions || [],
        stats: res.data.stats || DEFAULT_FOCUS_STATS,
      };
    },
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const sessions = focusData?.sessions || [];
  const focusStats = focusData?.stats || DEFAULT_FOCUS_STATS;

  useEffect(() => {
    if (!isRunning) return;
    completedHandledRef.current = false;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const handleSessionFinished = useCallback(async () => {
    if (completedHandledRef.current) return;
    completedHandledRef.current = true;
    setIsRunning(false);

    if (!isMuted && audioRef.current) {
      audioRef.current.play().catch(() => {});
    }

    const durationMins = Math.max(1, Math.round(modes[mode].duration / 60));
    try {
      const res = await focusService.completeSession({
        mode,
        durationMinutes: durationMins,
        taskTitle,
      });
      if (res.data.user) updateUser(res.data.user);
      if (res.data.xpEarned > 0) {
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.65 } });
        toast.success(`Focus session complete! +${res.data.xpEarned} XP`);
      } else {
        toast.success('Break complete! Ready for the next round.');
      }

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
      queryClient.invalidateQueries({ queryKey: queryKeys.focusStats(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.stats(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.challenges(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.badges(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.seasonCurrent(userId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.xpHistory(userId) });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record focus session');
    }
  }, [isMuted, mode, modes, queryClient, taskTitle, updateUser, user, userId]);

  useEffect(() => {
    if (timeLeft === 0 && isRunning) {
      handleSessionFinished();
    }
  }, [timeLeft, isRunning, handleSessionFinished]);

  const switchMode = (newMode) => {
    setMode(newMode);
    setIsRunning(false);
    const nextDuration =
      newMode === 'custom'
        ? Math.max(1, Number(customMinutes) || 25) * 60
        : modes[newMode].duration;
    setTimeLeft(nextDuration);
  };

  const handleCustomMinutesChange = (val) => {
    const num = Math.max(1, Math.min(180, Number(val) || 1));
    setCustomMinutes(num);
    if (mode === 'custom' && !isRunning) {
      setTimeLeft(num * 60);
    }
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(modes[mode].duration);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const toggleAmbient = () => {
    if (ambientOn) {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      setAmbientOn(false);
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        toast.error('Web Audio not supported in this browser');
        return;
      }
      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 0.35;
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = buffer;
      whiteNoise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 380;

      const gain = ctx.createGain();
      gain.gain.value = 0.25;

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      whiteNoise.start(0);

      audioCtxRef.current = ctx;
      ambientGainRef.current = gain;
      setAmbientOn(true);
    } catch (_) {
      toast.error('Unable to start ambient audio');
    }
  };

  const activeDuration = modes[mode].duration;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold">Focus Arena</h1>
          <p className="text-sm text-text-muted">
            Complete distraction-free sessions to earn Focus XP and unlock Focus Master.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={ambientOn ? 'primary' : 'secondary'}
            onClick={toggleAmbient}
          >
            {ambientOn ? 'Ambient: ON' : 'Ambient Focus Audio'}
          </Button>
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            className="p-2.5 bg-card border border-white/10 text-text-muted hover:text-white rounded-lg transition-colors"
            aria-label="Toggle sound"
          >
            {isMuted ? <FiVolumeX className="w-5 h-5" /> : <FiVolume2 className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Daily Focus Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-text-muted">Today's Sessions</p>
          <p className="text-2xl font-extrabold text-primary mt-1">{focusStats.todaySessions}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-text-muted">Focus Minutes Today</p>
          <p className="text-2xl font-extrabold text-secondary mt-1">{focusStats.todayMinutes}m</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-text-muted">Focus XP Today</p>
          <p className="text-2xl font-extrabold text-success mt-1">+{focusStats.todayXP} XP</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-text-muted">All-Time Focus</p>
          <p className="text-2xl font-extrabold mt-1">
            {focusStats.totalMinutes}m <span className="text-xs text-text-muted">({focusStats.totalSessions})</span>
          </p>
        </Card>
      </div>

      {/* Mode Selector */}
      <div className="flex flex-wrap gap-2 items-center">
        {Object.entries(modes).map(([key, value]) => (
          <button
            key={key}
            type="button"
            onClick={() => switchMode(key)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              mode === key
                ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-neon-purple'
                : 'bg-card text-text-muted hover:text-white border border-white/10'
            }`}
          >
            {value.label}
          </button>
        ))}

        {mode === 'custom' && (
          <div className="flex items-center gap-2 ml-2">
            <Input
              type="number"
              min={1}
              max={180}
              value={customMinutes}
              onChange={(e) => handleCustomMinutesChange(e.target.value)}
              className="w-24"
            />
            <span className="text-xs text-text-muted">mins</span>
          </div>
        )}
      </div>

      {/* Timer Card */}
      <Card className="flex flex-col items-center justify-center py-10 space-y-6">
        <div className="w-full max-w-md">
          <Input
            placeholder="Mission focus label (optional, e.g. System Design)"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
          />
        </div>

        <CircularProgress
          value={activeDuration - timeLeft}
          max={activeDuration}
          size={280}
          strokeWidth={10}
          color={modes[mode].color}
        >
          <div className="text-center">
            <p className="text-6xl font-extrabold font-mono tracking-tight">{formatTime(timeLeft)}</p>
            <p className="text-sm text-text-muted mt-2">{modes[mode].label}</p>
          </div>
        </CircularProgress>

        <div className="flex flex-wrap justify-center gap-3">
          <Button
            size="lg"
            icon={isRunning ? FiPause : FiPlay}
            onClick={() => setIsRunning(!isRunning)}
            className="px-8"
          >
            {isRunning ? 'Pause' : 'Start Focus'}
          </Button>
          <Button size="lg" variant="secondary" icon={FiRotateCcw} onClick={resetTimer}>
            Reset
          </Button>
        </div>
      </Card>

      {/* Session History */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <FiClock className="w-5 h-5 text-secondary" />
            Recent Focus Sessions
          </h2>
          <Badge variant="info">Total Focus XP: +{focusStats.totalFocusXP}</Badge>
        </div>
        {sessions.length === 0 ? (
          <p className="text-sm text-text-muted text-center py-6">
            Complete a focus session to record your history and earn XP!
          </p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {sessions.map((s) => (
              <div
                key={s._id}
                className="p-3 rounded-xl bg-surface/70 border border-white/10 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-sm">
                    {s.taskTitle || `${s.mode} session`}
                  </p>
                  <p className="text-xs text-text-muted">
                    {s.durationMinutes} min • {format(new Date(s.completedAt), 'MMM d, h:mm a')}
                  </p>
                </div>
                {s.xpEarned > 0 ? (
                  <Badge variant="success" size="sm">
                    <FiZap className="w-3 h-3 mr-0.5" />+{s.xpEarned} XP
                  </Badge>
                ) : (
                  <Badge variant="default" size="sm">Break</Badge>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <audio
        ref={audioRef}
        src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleQQAALrGz+L1gFgAAAC/6Oz4vGAQAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgG"
      />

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

export default FocusMode;
