import api from './api';

export const skillService = {
  getSkills: () => api.get('/api/skills'),
};
