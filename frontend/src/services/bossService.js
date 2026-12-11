import api from './api';

export const bossService = {
  getTodayBoss: () => api.get('/api/boss/today'),
  selectBoss: (data) => api.post('/api/boss/select', data),
  startBoss: () => api.put('/api/boss/start'),
  completeBoss: () => api.put('/api/boss/complete'),
  getHistory: () => api.get('/api/boss/history'),
};
