import api from './api';

export const battleService = {
  getBattles: () => api.get('/api/battles'),
  inviteBattle: (data) => api.post('/api/battles/invite', data),
  respondBattle: (id, action) => api.put(`/api/battles/${id}/respond`, { action }),
};
