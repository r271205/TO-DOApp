import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { FiPlay, FiPause, FiRotateCcw, FiVolume2, FiVolumeX } from 'react-icons/fi';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import CircularProgress from '../components/ui/CircularProgress';

const FocusMode = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes
  const [mode, setMode] = useState('pomodoro'); // pomodoro, shortBreak, longBreak
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef(null);

  const modes = {
    pomodoro: { duration: 25 * 60, label: 'Focus', color: '#6366F1' },
    shortBreak: { duration: 5 * 60, label: 'Short Break', color: '#10B981' },
    longBreak: { duration: 15 * 60, label: 'Long Break', color: '#06B6D4' },
  };

  useEffect(() => {
    if (!isRunning) return;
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

  useEffect(() => {
    if (timeLeft === 0 && isRunning) {
      setIsRunning(false);
      if (!isMuted && audioRef.current) {
        audioRef.current.play().catch(() => {});
      }
      if (mode === 'pomodoro') {
        setSessionsCompleted((prev) => prev + 1);
      }
    }
  }, [timeLeft, isRunning, mode, isMuted]);

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(modes[mode].duration);
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setIsRunning(false);
    setTimeLeft(modes[newMode].duration);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Focus Mode</h1>
        <button
          onClick={() => setIsMuted(!isMuted)}
          className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
        >
          {isMuted ? <FiVolumeX className="w-5 h-5" /> : <FiVolume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Mode Selector */}
      <div className="flex gap-2">
        {Object.entries(modes).map(([key, value]) => (
          <button
            key={key}
            onClick={() => switchMode(key)}
            className={`px-4 py-2 rounded-lg capitalize transition-colors ${
              mode === key
                ? 'bg-primary text-white'
                : 'bg-card text-gray-400 hover:text-white'
            }`}
          >
            {value.label}
          </button>
        ))}
      </div>

      {/* Timer */}
      <Card className="flex flex-col items-center justify-center py-12 space-y-8">
        <CircularProgress
          value={modes[mode].duration - timeLeft}
          max={modes[mode].duration}
          size={300}
          color={modes[mode].color}
        >
          <div className="text-center">
            <p className="text-7xl font-bold font-mono">{formatTime(timeLeft)}</p>
            <p className="text-xl text-gray-400 mt-2">{modes[mode].label}</p>
          </div>
        </CircularProgress>

        <div className="flex gap-4">
          <Button
            size="lg"
            icon={isRunning ? FiPause : FiPlay}
            onClick={toggleTimer}
            className="px-8"
          >
            {isRunning ? 'Pause' : 'Start'}
          </Button>
          <Button
            size="lg"
            variant="secondary"
            icon={FiRotateCcw}
            onClick={resetTimer}
          >
            Reset
          </Button>
        </div>
      </Card>

      {/* Sessions */}
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Today's Sessions</h2>
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <p className="text-4xl font-bold">{sessionsCompleted}</p>
            <p className="text-gray-400">Pomodoro sessions completed</p>
          </div>
          <div className="flex gap-1">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className={`w-8 h-8 rounded-full ${
                  i < sessionsCompleted ? 'bg-primary' : 'bg-card'
                }`}
              />
            ))}
          </div>
        </div>
      </Card>

      {/* Tips */}
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Focus Tips</h2>
        <ul className="space-y-2 text-gray-400">
          <li>• Work in focused 25-minute intervals</li>
          <li>• Take a short 5-minute break after each session</li>
          <li>• After 4 sessions, take a longer 15-minute break</li>
          <li>• Eliminate distractions during focus time</li>
          <li>• Stay hydrated and stretch during breaks</li>
        </ul>
      </Card>

      {/* Audio for notification */}
      <audio
        ref={audioRef}
        src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleQQAALrGz+L1gFgAAAC/6Oz4vGAQAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgGAAAAC5Oz4/GAYAAAALk7Pj8YBgAAAAAuTs+PxgG"
      />
    </motion.div>
  );
};

export default FocusMode;
