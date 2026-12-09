import api from './api';

export const challengeService = {
  getDailyChallenge: () => api.get('/api/challenges/daily'),
  completeChallenge: (data) => api.post('/api/challenges/complete', data),
};
