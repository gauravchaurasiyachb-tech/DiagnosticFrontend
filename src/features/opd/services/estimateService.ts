import apiClient from '../../../shared/services/apiClient';
import type { PagedResponse } from '../types/registration.types';
import type { EstimateRequest, EstimateResponse } from '../types/billing.types';

export const estimateService = {
  create: async (data: EstimateRequest): Promise<EstimateResponse> => {
    const response = await apiClient.post('/billing/estimates', data);
    return response.data.data;
  },

  getById: async (id: number): Promise<EstimateResponse> => {
    const response = await apiClient.get(`/billing/estimates/${id}`);
    return response.data.data;
  },

  search: async (siteId: string, uhidId: number, page = 0, size = 20) => {
    const response = await apiClient.get('/billing/estimates/search', { params: { siteId, uhidId, page, size } });
    return response.data.data as PagedResponse<EstimateResponse>;
  },

  discard: async (id: number, reason: string): Promise<void> => {
    await apiClient.post(`/billing/estimates/${id}/discard`, { reason });
  },
};
