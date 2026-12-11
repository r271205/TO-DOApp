import api from './api';

export const taskService = {
  getTasks: (params) => api.get('/api/tasks', { params }),
  getTask: (id) => api.get(`/api/tasks/${id}`),
  createTask: (data) => api.post('/api/tasks', data),
  updateTask: (id, data) => api.put(`/api/tasks/${id}`, data),
  reorderTasks: (orderedIds) => api.put('/api/tasks/reorder', { orderedIds }),
  deleteTask: (id) => api.delete(`/api/tasks/${id}`),
  completeTask: (id) => api.put(`/api/tasks/${id}/complete`),
  markIncomplete: (id) => api.put(`/api/tasks/${id}/incomplete`),
  getCalendarData: (params) => api.get('/api/tasks/calendar', { params }),
};
