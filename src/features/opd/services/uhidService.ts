import apiClient from '../../../shared/services/apiClient';
import type {
  UhidApprovalRequest,
  UhidRequest,
  UhidResponse,
  PagedResponse,
} from '../types/registration.types';

export const uhidService = {
  create: async (data: UhidRequest): Promise<UhidResponse> => {
    const response = await apiClient.post('/patients/uhid', data);
    return response.data.data;
  },

  getById: async (id: number): Promise<UhidResponse> => {
    const response = await apiClient.get(`/patients/uhid/${id}`);
    return response.data.data;
  },

  getByNumber: async (uhidNumber: string): Promise<UhidResponse> => {
    const response = await apiClient.get(`/patients/uhid/number/${uhidNumber}`);
    return response.data.data;
  },

  search: async (siteId: string, query: string, page = 0, size = 20): Promise<PagedResponse<UhidResponse>> => {
    const response = await apiClient.get('/patients/uhid/search', {
      params: { siteId, query, page, size },
    });
    return response.data.data;
  },

  update: async (id: number, data: UhidRequest): Promise<UhidResponse> => {
    const response = await apiClient.put(`/patients/uhid/${id}`, data);
    return response.data.data;
  },

  discard: async (id: number, reason: string): Promise<void> => {
    await apiClient.delete(`/patients/uhid/${id}`, { data: { reason } });
  },

  approve: async (id: number, data: UhidApprovalRequest): Promise<UhidResponse> => {
    const response = await apiClient.post(`/patients/uhid/${id}/approve`, data);
    return response.data.data;
  },
};
