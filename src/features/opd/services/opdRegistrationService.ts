import apiClient from '../../../shared/services/apiClient';
import type {
  AuditLogResponse,
  ConsultantReassignRequest,
  OpdRegistrationRequest,
  OpdRegistrationResponse,
  PagedResponse,
} from '../types/registration.types';

export const opdRegistrationService = {
  create: async (data: OpdRegistrationRequest): Promise<OpdRegistrationResponse> => {
    const response = await apiClient.post('/patients/opd-registrations', data);
    return response.data.data;
  },

  getById: async (id: number): Promise<OpdRegistrationResponse> => {
    const response = await apiClient.get(`/patients/opd-registrations/${id}`);
    return response.data.data;
  },

  getByNumber: async (registrationNumber: string): Promise<OpdRegistrationResponse> => {
    const response = await apiClient.get(`/patients/opd-registrations/number/${registrationNumber}`);
    return response.data.data;
  },

  search: async (params: {
    siteId: string;
    uhidId?: number;
    fromDate?: string;
    toDate?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<OpdRegistrationResponse>> => {
    const response = await apiClient.get('/patients/opd-registrations/search', { params });
    return response.data.data;
  },

  update: async (id: number, data: OpdRegistrationRequest): Promise<OpdRegistrationResponse> => {
    const response = await apiClient.put(`/patients/opd-registrations/${id}`, data);
    return response.data.data;
  },

  discard: async (id: number, reason: string): Promise<void> => {
    await apiClient.delete(`/patients/opd-registrations/${id}`, { data: { reason } });
  },

  updateSpecialRemarks: async (id: number, specialRemarks: string): Promise<OpdRegistrationResponse> => {
    const response = await apiClient.patch(`/patients/opd-registrations/${id}/special-remarks`, { specialRemarks });
    return response.data.data;
  },

  updateReferredBy: async (id: number, newReferredBy: string): Promise<OpdRegistrationResponse> => {
    const response = await apiClient.patch(`/patients/opd-registrations/${id}/referred-by`, { newReferredBy });
    return response.data.data;
  },

  updateConsultant: async (id: number, data: ConsultantReassignRequest): Promise<OpdRegistrationResponse> => {
    const response = await apiClient.patch(`/patients/opd-registrations/${id}/consultant`, data);
    return response.data.data;
  },

  getAuditLog: async (id: number): Promise<AuditLogResponse[]> => {
    const response = await apiClient.get(`/patients/opd-registrations/${id}/audit-log`);
    return response.data.data;
  },
};
