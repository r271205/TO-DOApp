import api from './api';

export const armoryService = {
  getArmory: () => api.get('/api/armory'),
  equipItem: (itemId, unequip = false) => api.put('/api/armory/equip', { itemId, unequip }),
};
