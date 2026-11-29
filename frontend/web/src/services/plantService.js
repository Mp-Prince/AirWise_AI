import apiClient from './apiClient';

/**
 * Indoor plant suggestions & care reminders API client (Phase 10).
 */
export const plantService = {
  async getSuggestions(params = {}) {
    const response = await apiClient.get('/plants/suggestions', { params });
    return response.data;
  },

  async listReminders() {
    const response = await apiClient.get('/plants/reminders');
    return response.data;
  },

  async getCareSummary() {
    const response = await apiClient.get('/plants/care-summary');
    return response.data;
  },

  async createReminder(payload) {
    const response = await apiClient.post('/plants/reminders', payload);
    return response.data;
  },

  async updateReminder(reminderId, payload) {
    const response = await apiClient.patch(`/plants/reminders/${reminderId}`, payload);
    return response.data;
  },

  async completeReminder(reminderId) {
    const response = await apiClient.post(`/plants/reminders/${reminderId}/complete`);
    return response.data;
  },

  async deleteReminder(reminderId) {
    await apiClient.delete(`/plants/reminders/${reminderId}`);
  },

  async addToPlanner(reminderId, payload = {}) {
    const response = await apiClient.post(`/plants/reminders/${reminderId}/add-to-planner`, payload);
    return response.data;
  },
};

export default plantService;
