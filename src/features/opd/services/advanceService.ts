import apiClient from '../../../shared/services/apiClient';
import type {
  AdvanceTransactionRequest,
  PatientAdvanceRequest,
  PatientAdvanceResponse,
} from '../types/billing.types';

export const advanceService = {
  createCard: async (data: PatientAdvanceRequest): Promise<PatientAdvanceResponse> => {
    const response = await apiClient.post('/billing/advance/cards', data);
    return response.data.data;
  },

  getByUhid: async (uhidId: number): Promise<PatientAdvanceResponse[]> => {
    const response = await apiClient.get(`/billing/advance/patient/${uhidId}`);
    return response.data.data;
  },

  deposit: async (cardId: number, data: AdvanceTransactionRequest): Promise<PatientAdvanceResponse> => {
    const response = await apiClient.post(`/billing/advance/cards/${cardId}/deposit`, data);
    return response.data.data;
  },

  refund: async (cardId: number, data: AdvanceTransactionRequest): Promise<PatientAdvanceResponse> => {
    const response = await apiClient.post(`/billing/advance/cards/${cardId}/refund`, data);
    return response.data.data;
  },

  discardTransaction: async (transactionId: number, reason: string): Promise<void> => {
    await apiClient.post(`/billing/advance/transactions/${transactionId}/discard`, { reason });
  },
};
