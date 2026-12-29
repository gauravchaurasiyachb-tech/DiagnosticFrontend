import apiClient from '../../../shared/services/apiClient';
import type { OrganizationResponse, PagedResponse } from '../types/registration.types';

export const organizationService = {
  search: async (query: string, isTpa?: boolean): Promise<PagedResponse<OrganizationResponse>> => {
    const response = await apiClient.get('/patients/organizations', {
      params: { search: query, isTpa },
    });
    return response.data.data;
  },
};
