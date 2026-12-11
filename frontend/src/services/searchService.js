import api from './api';

export const searchService = {
  search: (q, signal) => api.get('/api/search', { params: { q }, signal }),
};
