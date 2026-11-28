import apiClient from './apiClient';

/**
 * Family groups, invitations, roles, shared goals, and opt-in progress API service (Phase 8).
 */
export const familyService = {
  async listFamilies() {
    const response = await apiClient.get('/families');
    return response.data;
  },

  async createFamily(payload) {
    const response = await apiClient.post('/families', payload);
    return response.data;
  },

  async getFamilyDetail(familyId) {
    const response = await apiClient.get(`/families/${familyId}`);
    return response.data;
  },

  async generateInvitation(familyId) {
    const response = await apiClient.post(`/families/${familyId}/invitations`);
    return response.data;
  },

  async joinFamily(payload) {
    const response = await apiClient.post('/families/join', payload);
    return response.data;
  },

  async leaveFamily(familyId) {
    await apiClient.post(`/families/${familyId}/leave`);
  },

  async updateSharing(familyId, payload) {
    const response = await apiClient.patch(`/families/${familyId}/sharing`, payload);
    return response.data;
  },

  async changeMemberRole(familyId, memberId, role) {
    const response = await apiClient.patch(`/families/${familyId}/members/${memberId}/role`, { role });
    return response.data;
  },

  async addDependent(familyId, payload) {
    const response = await apiClient.post(`/families/${familyId}/dependents`, payload);
    return response.data;
  },

  async removeMember(familyId, targetId) {
    await apiClient.delete(`/families/${familyId}/members/${targetId}`);
  },

  async createGoal(familyId, payload) {
    const response = await apiClient.post(`/families/${familyId}/goals`, payload);
    return response.data;
  },

  async getProgress(familyId) {
    const response = await apiClient.get(`/families/${familyId}/progress`);
    return response.data;
  },
};

export default familyService;
