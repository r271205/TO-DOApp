import api from './api';

export const friendsService = {
  getFriends: () => api.get('/api/friends'),
  searchUsers: (q, config = {}) => api.get('/api/friends/search', { params: { q }, ...config }),
  sendRequest: (recipientId) => api.post('/api/friends/request', { recipientId }),
  respondToRequest: (friendshipId, action) => api.put('/api/friends/respond', { friendshipId, action }),
  removeFriend: (friendUserId) => api.delete(`/api/friends/${friendUserId}`),
  getFriendProfile: (friendUserId) => api.get(`/api/friends/${friendUserId}/profile`),
  getFriendsFeed: () => api.get('/api/friends/feed'),
  bumpFriend: (friendUserId) => api.post(`/api/friends/${friendUserId}/bump`),
};
