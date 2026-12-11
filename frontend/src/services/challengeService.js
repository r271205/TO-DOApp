import api from './api';

export const challengeService = {
  getAllChallenges: () => api.get('/api/challenges'),
  getDailyChallenge: () => api.get('/api/challenges/daily'),
  completeChallenge: (data) => api.post('/api/challenges/complete', data),
};
