import apiClient from '../../../shared/services/apiClient';
import type {
  DiscountRequest,
  ReceiptRequest,
  ReceiptResponse,
  RegistrationBalanceResponse,
  ServiceChargeRequest,
  ServiceChargeResponse,
} from '../types/billing.types';

export const serviceChargeService = {
  create: async (data: ServiceChargeRequest): Promise<ServiceChargeResponse> => {
    const response = await apiClient.post('/billing/charges', data);
    return response.data.data;
  },

  listForRegistration: async (opdRegistrationId: number): Promise<ServiceChargeResponse[]> => {
    const response = await apiClient.get(`/billing/charges/registration/${opdRegistrationId}`);
    return response.data.data;
  },

  addDiscount: async (chargeId: number, data: DiscountRequest): Promise<ServiceChargeResponse> => {
    const response = await apiClient.post(`/billing/charges/${chargeId}/discount`, data);
    return response.data.data;
  },

  cancel: async (chargeId: number, reason: string): Promise<void> => {
    await apiClient.post(`/billing/charges/${chargeId}/cancel`, { reason });
  },
};

export const receiptService = {
  createReceipt: async (data: ReceiptRequest): Promise<ReceiptResponse> => {
    const response = await apiClient.post('/billing/receipts', data);
    return response.data.data;
  },

  createRefund: async (data: ReceiptRequest): Promise<ReceiptResponse> => {
    const response = await apiClient.post('/billing/refunds', data);
    return response.data.data;
  },

  discard: async (id: number, reason: string): Promise<void> => {
    await apiClient.post(`/billing/receipts/${id}/discard`, { reason });
  },

  listForRegistration: async (opdRegistrationId: number): Promise<ReceiptResponse[]> => {
    const response = await apiClient.get(`/billing/registration/${opdRegistrationId}/receipts`);
    return response.data.data;
  },

  getBalance: async (opdRegistrationId: number): Promise<RegistrationBalanceResponse> => {
    const response = await apiClient.get(`/billing/registration/${opdRegistrationId}/balance`);
    return response.data.data;
  },
};
