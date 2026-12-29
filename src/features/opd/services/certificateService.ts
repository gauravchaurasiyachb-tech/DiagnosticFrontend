import apiClient from '../../../shared/services/apiClient';
import type { CertificateRequest, CertificateResponse } from '../types/certificate.types';

export const certificateService = {
  create: async (data: CertificateRequest): Promise<CertificateResponse> => {
    const response = await apiClient.post('/certificates', data);
    return response.data.data;
  },

  getById: async (id: number): Promise<CertificateResponse> => {
    const response = await apiClient.get(`/certificates/${id}`);
    return response.data.data;
  },

  listForRegistration: async (opdRegistrationId: number): Promise<CertificateResponse[]> => {
    const response = await apiClient.get(`/certificates/registration/${opdRegistrationId}`);
    return response.data.data;
  },

  listForPatient: async (uhidId: number): Promise<CertificateResponse[]> => {
    const response = await apiClient.get(`/certificates/patient/${uhidId}`);
    return response.data.data;
  },

  discard: async (id: number, reason: string): Promise<void> => {
    await apiClient.post(`/certificates/${id}/discard`, { reason });
  },
};
