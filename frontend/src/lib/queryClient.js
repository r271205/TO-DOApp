import { QueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { taskService } from '../services/taskService';
import { analyticsService } from '../services/analyticsService';
import { leaderboardService } from '../services/leaderboardService';
import { bossService } from '../services/bossService';
import { challengeService } from '../services/challengeService';
import { skillService } from '../services/skillService';
import { seasonService } from '../services/seasonService';
import { badgeService } from '../services/badgeService';
import { armoryService } from '../services/armoryService';
import { friendsService } from '../services/friendsService';
import { battleService } from '../services/battleService';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute default
      gcTime: 10 * 60 * 1000, // 10 minutes cache retention
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export const queryKeys = {
  tasks: (userId, params = {}) => ['tasks', userId, params],
  tasksAllPrefix: (userId) => ['tasks', userId],
  stats: (userId) => ['stats', userId],
  weeklyAnalytics: (userId) => ['analytics', 'weekly', userId],
  analyticsPeriod: (userId, period) => ['analytics', period, userId],
  heatmap: (userId, year) => ['heatmap', userId, year],
  calendarMonth: (userId, year, month) => ['calendar', userId, year, month],
  bossToday: (userId) => ['boss', 'today', userId],
  bossHistory: (userId) => ['boss', 'history', userId],
  challenges: (userId) => ['challenges', userId],
  badges: (userId) => ['badges', userId],
  skills: (userId) => ['skills', userId],
  seasonCurrent: (userId) => ['season', 'current', userId],
  seasonHistory: (userId) => ['season', 'history', userId],
  armory: (userId) => ['armory', userId],
  leaderboard: (userId, category, search, page) => ['leaderboard', userId, category, search, page],
  friends: (userId) => ['friends', userId],
  friendsFeed: (userId) => ['friends', 'feed', userId],
  battles: (userId) => ['battles', userId],
  focusStats: (userId) => ['focus', userId],
  notifications: (userId) => ['notifications', userId],
  progression: (userId) => ['progression', userId],
  xpHistory: (userId) => ['progression', 'history', userId],
  activities: (userId) => ['activities', userId],
};

// Dynamic chunk prefetcher for instant route transitions
const chunkPrefetchers = {
  '/dashboard': () => import('../pages/Dashboard'),
  '/tasks': () => import('../pages/Tasks'),
  '/calendar': () => import('../pages/Calendar'),
  '/boss-battle': () => import('../pages/BossBattle'),
  '/skill-tree': () => import('../pages/SkillTree'),
  '/season-pass': () => import('../pages/SeasonPass'),
  '/leaderboard': () => import('../pages/Leaderboard'),
  '/friends': () => import('../pages/Friends'),
  '/battles': () => import('../pages/Battles'),
  '/badges': () => import('../pages/Badges'),
  '/statistics': () => import('../pages/Statistics'),
  '/focus': () => import('../pages/FocusMode'),
  '/armory': () => import('../pages/Armory'),
  '/profile': () => import('../pages/Profile'),
  '/settings': () => import('../pages/Settings'),
};

export const prefetchRoute = (path, userId) => {
  const loadChunk = chunkPrefetchers[path];
  if (loadChunk) {
    loadChunk().catch(() => {});
  }
  if (!userId) return;

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  switch (path) {
    case '/dashboard':
      queryClient.prefetchQuery({
        queryKey: queryKeys.stats(userId),
        queryFn: () => analyticsService.getAllStats().then((r) => r.data.stats),
        staleTime: 30 * 1000,
      });
      queryClient.prefetchQuery({
        queryKey: queryKeys.tasks(userId, { date: todayStr }),
        queryFn: () => taskService.getTasks({ date: todayStr }).then((r) => r.data.tasks || []),
      });
      break;
    case '/tasks':
      queryClient.prefetchQuery({
        queryKey: queryKeys.tasks(userId, {}),
        queryFn: () => taskService.getTasks().then((r) => r.data.tasks || []),
      });
      break;
    case '/boss-battle':
      queryClient.prefetchQuery({
        queryKey: queryKeys.bossToday(userId),
        queryFn: () => bossService.getTodayBoss().then((r) => r.data),
      });
      break;
    case '/skill-tree':
      queryClient.prefetchQuery({
        queryKey: queryKeys.skills(userId),
        queryFn: () => skillService.getSkills().then((r) => r.data.skills || []),
        staleTime: 2 * 60 * 1000,
      });
      break;
    case '/season-pass':
      queryClient.prefetchQuery({
        queryKey: queryKeys.seasonCurrent(userId),
        queryFn: () => seasonService.getCurrentSeason().then((r) => r.data),
        staleTime: 2 * 60 * 1000,
      });
      break;
    case '/leaderboard':
      queryClient.prefetchQuery({
        queryKey: queryKeys.leaderboard(userId, 'global', '', 1),
        queryFn: () =>
          leaderboardService.getLeaderboard({ category: 'global', search: '', page: 1, limit: 12 }).then((r) => r.data),
        staleTime: 60 * 1000,
      });
      break;
    case '/friends':
      queryClient.prefetchQuery({
        queryKey: queryKeys.friends(userId),
        queryFn: () => friendsService.getFriends().then((r) => r.data),
        staleTime: 60 * 1000,
      });
      break;
    case '/battles':
      queryClient.prefetchQuery({
        queryKey: queryKeys.battles(userId),
        queryFn: () => battleService.getBattles().then((r) => r.data.battles || []),
        staleTime: 60 * 1000,
      });
      break;
    case '/badges':
      queryClient.prefetchQuery({
        queryKey: queryKeys.badges(userId),
        queryFn: () => badgeService.getUserBadges().then((r) => r.data.badges),
        staleTime: 2 * 60 * 1000,
      });
      break;
    case '/armory':
      queryClient.prefetchQuery({
        queryKey: queryKeys.armory(userId),
        queryFn: () => armoryService.getArmory().then((r) => r.data),
        staleTime: 3 * 60 * 1000,
      });
      break;
    case '/challenges':
      queryClient.prefetchQuery({
        queryKey: queryKeys.challenges(userId),
        queryFn: () => challengeService.getAllChallenges().then((r) => r.data.challenges),
      });
      break;
    default:
      break;
  }
};
