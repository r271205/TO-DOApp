import api from './api';

export const progressionService = {
  getProgression: () => api.get('/api/progression'),
  getHistory: (params) => api.get('/api/progression/history', { params }),
};
