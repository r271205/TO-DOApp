import api from './api';

export const seasonService = {
  getCurrentSeason: () => api.get('/api/season/current'),
  claimReward: (tierLevel) => api.post('/api/season/claim', { tierLevel }),
  getHistory: () => api.get('/api/season/history'),
};
