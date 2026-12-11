import api from './api';

export const activityService = {
  getActivities: (params) => api.get('/api/activities', { params }),
};
