import api from './api';

export const badgeService = {
  getAllBadges: () => api.get('/api/badges'),
  getUserBadges: () => api.get('/api/badges/user'),
  initializeBadges: () => api.post('/api/badges/initialize'),
};
