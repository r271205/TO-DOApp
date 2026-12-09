import api from './api';

export const analyticsService = {
  getDailyAnalytics: (params) => api.get('/api/analytics/daily', { params }),
  getWeeklyAnalytics: (params) => api.get('/api/analytics/weekly', { params }),
  getMonthlyAnalytics: (params) => api.get('/api/analytics/monthly', { params }),
  getYearlyAnalytics: (params) => api.get('/api/analytics/yearly', { params }),
  getHeatmapData: (params) => api.get('/api/analytics/heatmap', { params }),
  getProductivityScore: () => api.get('/api/analytics/productivity-score'),
  getAllStats: () => api.get('/api/analytics/stats'),
};
