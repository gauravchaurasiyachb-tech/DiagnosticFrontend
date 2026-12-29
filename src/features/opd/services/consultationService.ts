import apiClient from '../../../shared/services/apiClient';
import type {
  ApprovalRequest,
  ClinicalOrderRequest,
  ClinicalOrderResponse,
  ConsultationRequest,
  ConsultationResponse,
  MedicineAdviceRequest,
  MedicineAdviceResponse,
  VitalsEntryRequest,
  VitalsEntryResponse,
} from '../types/consultation.types';

export const consultationService = {
  create: async (data: ConsultationRequest): Promise<ConsultationResponse> => {
    const response = await apiClient.post('/consultations', data);
    return response.data.data;
  },

  getById: async (id: number): Promise<ConsultationResponse> => {
    const response = await apiClient.get(`/consultations/${id}`);
    return response.data.data;
  },

  getByRegistration: async (opdRegistrationId: number): Promise<ConsultationResponse> => {
    const response = await apiClient.get(`/consultations/by-registration/${opdRegistrationId}`);
    return response.data.data;
  },

  getHistory: async (uhidId: number): Promise<ConsultationResponse[]> => {
    const response = await apiClient.get(`/consultations/patient/${uhidId}/history`);
    return response.data.data;
  },

  update: async (id: number, data: ConsultationRequest): Promise<ConsultationResponse> => {
    const response = await apiClient.put(`/consultations/${id}`, data);
    return response.data.data;
  },

  setApproval: async (id: number, data: ApprovalRequest): Promise<ConsultationResponse> => {
    const response = await apiClient.post(`/consultations/${id}/approval`, data);
    return response.data.data;
  },
};

export const vitalsService = {
  record: async (consultationId: number, data: VitalsEntryRequest): Promise<VitalsEntryResponse> => {
    const response = await apiClient.post(`/consultations/${consultationId}/vitals`, data);
    return response.data.data;
  },

  getTimeline: async (consultationId: number): Promise<VitalsEntryResponse[]> => {
    const response = await apiClient.get(`/consultations/${consultationId}/vitals`);
    return response.data.data;
  },

  getTimelineForPatient: async (uhidId: number): Promise<VitalsEntryResponse[]> => {
    const response = await apiClient.get(`/consultations/patient/${uhidId}/vitals-history`);
    return response.data.data;
  },

  discard: async (vitalsId: number): Promise<void> => {
    await apiClient.delete(`/consultations/vitals/${vitalsId}`);
  },
};

export const medicineAdviceService = {
  list: async (consultationId: number): Promise<MedicineAdviceResponse[]> => {
    const response = await apiClient.get(`/consultations/${consultationId}/medicine-advice`);
    return response.data.data;
  },

  saveAll: async (consultationId: number, data: MedicineAdviceRequest[]): Promise<MedicineAdviceResponse[]> => {
    const response = await apiClient.put(`/consultations/${consultationId}/medicine-advice`, data);
    return response.data.data;
  },
};

export const clinicalOrderService = {
  list: async (consultationId: number): Promise<ClinicalOrderResponse[]> => {
    const response = await apiClient.get(`/consultations/${consultationId}/orders`);
    return response.data.data;
  },

  saveAll: async (consultationId: number, data: ClinicalOrderRequest[]): Promise<ClinicalOrderResponse[]> => {
    const response = await apiClient.put(`/consultations/${consultationId}/orders`, data);
    return response.data.data;
  },
};
