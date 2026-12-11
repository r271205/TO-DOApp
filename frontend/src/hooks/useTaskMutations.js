import { useRef, useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { taskService } from '../services/taskService';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';

const DIFFICULTY_XP = { easy: 10, medium: 20, hard: 35, epic: 50 };

/**
 * Shared optimistic task completion / undo hook with rapid-click locking and rollback.
 */
export const useTaskMutations = ({ onLevelOrBadge } = {}) => {
  const qc = useQueryClient();
  const { user, updateUser } = useAuth();
  const userId = user?.id || user?._id;
  const pendingRef = useRef(new Set());
  const [pendingIds, setPendingIds] = useState([]);

  const setPending = (taskId, isPending) => {
    if (isPending) pendingRef.current.add(taskId);
    else pendingRef.current.delete(taskId);
    setPendingIds(Array.from(pendingRef.current));
  };

  const toggleTaskStatus = useCallback(
    async (task) => {
      if (!task?._id) return;
      if (pendingRef.current.has(task._id)) {
        return; // Prevent rapid double-submissions
      }

      setPending(task._id, true);
      const isCurrentlyDone = task.status === 'completed';
      const nextStatus = isCurrentlyDone ? 'incomplete' : 'completed';
      const potentialXP = !isCurrentlyDone && !task.xpAwarded ? (DIFFICULTY_XP[task.difficulty] || 20) : 0;

      // Cancel outgoing task queries so stale responses do not overwrite optimistic state
      await qc.cancelQueries({ queryKey: queryKeys.tasksAllPrefix(userId) });

      const previousTaskQueries = qc.getQueriesData({ queryKey: queryKeys.tasksAllPrefix(userId) });
      const previousUserSnapshot = user ? { ...user } : null;

      // 1. Instant optimistic cache update across all task lists
      qc.setQueriesData({ queryKey: queryKeys.tasksAllPrefix(userId) }, (old) => {
        if (!Array.isArray(old)) return old;
        return old.map((t) =>
          t._id === task._id
            ? {
                ...t,
                status: nextStatus,
                completedAt: nextStatus === 'completed' ? new Date().toISOString() : null,
                xpEarned: nextStatus === 'completed' && !t.xpAwarded ? potentialXP : t.xpEarned,
              }
            : t
        );
      });

      // 2. Instant optimistic XP & HUD feedback (<10ms perceived response)
      if (!isCurrentlyDone) {
        confetti({ particleCount: 40, spread: 55, origin: { y: 0.7 } });
        if (potentialXP > 0 && previousUserSnapshot) {
          updateUser({
            currentXP: (previousUserSnapshot.currentXP || 0) + potentialXP,
            totalXP: (previousUserSnapshot.totalXP || 0) + potentialXP,
          });
          toast.success(`Mission Complete! +${potentialXP} XP`);
        } else {
          toast.success('Mission Complete!');
        }
      } else {
        toast.success('Mission marked incomplete');
      }

      // 3. Execute authoritative backend mutation in the background
      try {
        const res = isCurrentlyDone
          ? await taskService.markIncomplete(task._id)
          : await taskService.completeTask(task._id);

        if (res.data.user) {
          updateUser(res.data.user);
        }

        if (res.data.task) {
          qc.setQueriesData({ queryKey: queryKeys.tasksAllPrefix(userId) }, (old) => {
            if (!Array.isArray(old)) return old;
            return old.map((t) => (t._id === res.data.task._id ? res.data.task : t));
          });
        }

        if (
          !isCurrentlyDone &&
          onLevelOrBadge &&
          (res.data.leveledUp || res.data.rankedUp || (res.data.newlyUnlockedBadges || []).length > 0)
        ) {
          onLevelOrBadge({
            open: true,
            level: res.data.user?.currentLevel || user?.currentLevel,
            rank: res.data.user?.rank || user?.rank,
            xpEarned: res.data.xpEarned,
            badges: res.data.newlyUnlockedBadges || [],
          });
        }

        // Background cache invalidation (non-blocking)
        qc.invalidateQueries({ queryKey: queryKeys.stats(userId) });
        qc.invalidateQueries({ queryKey: queryKeys.weeklyAnalytics(userId) });
        qc.invalidateQueries({ queryKey: queryKeys.challenges(userId) });
        qc.invalidateQueries({ queryKey: ['calendar', userId] });
        qc.invalidateQueries({ queryKey: ['heatmap', userId] });
        if (!isCurrentlyDone) {
          qc.invalidateQueries({ queryKey: queryKeys.skills(userId) });
          qc.invalidateQueries({ queryKey: queryKeys.seasonCurrent(userId) });
          qc.invalidateQueries({ queryKey: queryKeys.badges(userId) });
          qc.invalidateQueries({ queryKey: ['leaderboard', userId] });
        }
      } catch (err) {
        // 4. Rollback optimistic changes on failure
        previousTaskQueries.forEach(([key, data]) => {
          qc.setQueryData(key, data);
        });
        if (previousUserSnapshot) {
          updateUser(previousUserSnapshot);
        }
        toast.error(err.response?.data?.message || 'Mission update failed — reverted');
      } finally {
        setPending(task._id, false);
      }
    },
    [onLevelOrBadge, qc, updateUser, user, userId]
  );

  return {
    toggleTaskStatus,
    pendingIds,
    isTaskPending: (id) => pendingRef.current.has(id),
  };
};
