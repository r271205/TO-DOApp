import api from './api';

export const leaderboardService = {
  getLeaderboard: (params) => api.get('/api/leaderboard', { params }),
};
