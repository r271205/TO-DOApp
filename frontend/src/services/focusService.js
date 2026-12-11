import api from './api';

export const focusService = {
  completeSession: (data) => api.post('/api/focus/sessions', data),
  getStats: () => api.get('/api/focus/sessions'),
};
