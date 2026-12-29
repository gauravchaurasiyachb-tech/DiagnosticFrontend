import apiClient from '../../../shared/services/apiClient';
import {
  ApprovalRequest,
  LabOrder,
  LabOrderRequest,
  LabOrderStatus,
  Priority,
  SampleCollectionRequest,
  SaveResultsRequest,
} from '../types/lab.types';

export const labOrderService = {
  create: async (data: LabOrderRequest): Promise<LabOrder> => {
    const response = await apiClient.post('/diagnostic/orders', data);
    return response.data.data;
  },

  getAll: async (params?: { status?: LabOrderStatus; patientUhid?: string }): Promise<LabOrder[]> => {
    const response = await apiClient.get('/diagnostic/orders', { params });
    return response.data.data;
  },

  getById: async (id: number): Promise<LabOrder> => {
    const response = await apiClient.get(`/diagnostic/orders/${id}`);
    return response.data.data;
  },

  getByOrderNumber: async (orderNumber: string): Promise<LabOrder> => {
    const response = await apiClient.get(`/diagnostic/orders/number/${orderNumber}`);
    return response.data.data;
  },

  getByPatient: async (patientUhid: string): Promise<LabOrder[]> => {
    const response = await apiClient.get(`/diagnostic/orders/patient/${patientUhid}`);
    return response.data.data;
  },

  search: async (query: string): Promise<LabOrder[]> => {
    const response = await apiClient.get('/diagnostic/orders/search', {
      params: { query }
    });
    return response.data.data;
  },

  pendingCollection: async (): Promise<LabOrder[]> => {
    const response = await apiClient.get('/diagnostic/orders/pending/collection');
    return response.data.data;
  },

  pendingResults: async (): Promise<LabOrder[]> => {
    const response = await apiClient.get('/diagnostic/orders/pending/results');
    return response.data.data;
  },

  pendingApproval: async (): Promise<LabOrder[]> => {
    const response = await apiClient.get('/diagnostic/orders/pending/approval');
    return response.data.data;
  },

  updateStatus: async (id: number, status: LabOrderStatus): Promise<LabOrder> => {
    const response = await apiClient.put(`/diagnostic/orders/${id}/status`, null, {
      params: { status }
    });
    return response.data.data;
  },

  updatePriority: async (id: number, priority: Priority): Promise<LabOrder> => {
    const response = await apiClient.put(`/diagnostic/orders/${id}/priority`, null, {
      params: { priority }
    });
    return response.data.data;
  },

  collectSample: async (id: number, data: SampleCollectionRequest): Promise<LabOrder> => {
    const response = await apiClient.post(`/diagnostic/orders/${id}/collect-sample`, data);
    return response.data.data;
  },

  saveResults: async (id: number, testId: number, data: SaveResultsRequest): Promise<LabOrder> => {
    const response = await apiClient.put(`/diagnostic/orders/${id}/tests/${testId}/results`, data);
    return response.data.data;
  },

  setApproval: async (id: number, data: ApprovalRequest): Promise<LabOrder> => {
    const response = await apiClient.post(`/diagnostic/orders/${id}/approval`, data);
    return response.data.data;
  },
};
