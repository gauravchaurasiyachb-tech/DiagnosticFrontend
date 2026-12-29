import apiClient from '../../../shared/services/apiClient';

export interface TestParameter {
  id: number;
  testId: number;
  testCode: string;
  name: string;
  unit?: string;
  referenceRange?: string;
  method?: string;
  sortOrder: number;
  printable: boolean;
}

export interface MachineResult {
  id: number;
  analyzer: string;
  orderNumber: string;
  parameterName: string;
  value: string;
  unit?: string;
  status: string;
  note?: string;
  createdAt: string;
}

export interface SampleBoardRow {
  orderNumber: string;
  patientName?: string;
  patientUhid: string;
  status: string;
  sampleLocation: string;
  sampleGroupCode?: string;
  analyzerName?: string;
}

export interface LabConsumption {
  id: number;
  orderNumber?: string;
  itemName: string;
  quantity: number;
  unit?: string;
  note?: string;
  createdAt: string;
}

export const diagnosticWorkbenchService = {
  parameters: async (testId: number): Promise<TestParameter[]> => {
    const response = await apiClient.get(`/diagnostic/tests/${testId}/parameters`);
    return response.data.data;
  },
  parametersByCode: async (code: string): Promise<TestParameter[]> => {
    const response = await apiClient.get(`/diagnostic/tests/by-code/${encodeURIComponent(code)}/parameters`);
    return response.data.data;
  },
  addParameter: async (testId: number, payload: { name: string; unit?: string; referenceRange?: string; method?: string }): Promise<TestParameter> => {
    const response = await apiClient.post(`/diagnostic/tests/${testId}/parameters`, payload);
    return response.data.data;
  },
  deleteParameter: async (testId: number, parameterId: number): Promise<void> => {
    await apiClient.delete(`/diagnostic/tests/${testId}/parameters/${parameterId}`);
  },
  inbox: async (): Promise<MachineResult[]> => {
    const response = await apiClient.get('/diagnostic/machine');
    return response.data.data;
  },
  receive: async (payload: { analyzer: string; orderNumber: string; parameterName: string; value: string; unit?: string }): Promise<MachineResult> => {
    const response = await apiClient.post('/diagnostic/machine', payload);
    return response.data.data;
  },
  apply: async (id: number): Promise<MachineResult> => {
    const response = await apiClient.post(`/diagnostic/machine/${id}/apply`);
    return response.data.data;
  },
  board: async (): Promise<SampleBoardRow[]> => {
    const response = await apiClient.get('/diagnostic/flow/board');
    return response.data.data;
  },
  group: async (orderNumber: string, code: string) => {
    const response = await apiClient.post(`/diagnostic/flow/${encodeURIComponent(orderNumber)}/group`, { code });
    return response.data.data;
  },
  dispatch: async (orderNumber: string, text: string) => {
    const response = await apiClient.post(`/diagnostic/flow/${encodeURIComponent(orderNumber)}/dispatch`, { text });
    return response.data.data;
  },
  attachReport: async (orderNumber: string, fileName: string, note?: string) => {
    const response = await apiClient.post(`/diagnostic/flow/${encodeURIComponent(orderNumber)}/report`, { fileName, note });
    return response.data.data;
  },
  radiology: async (orderNumber: string, text?: string) => {
    const response = await apiClient.post(`/diagnostic/flow/${encodeURIComponent(orderNumber)}/radiology`, { text });
    return response.data.data;
  },
  consumption: async (): Promise<LabConsumption[]> => {
    const response = await apiClient.get('/diagnostic/flow/consumption');
    return response.data.data;
  },
  consume: async (payload: { orderNumber?: string; itemName: string; quantity: number; unit?: string; note?: string }): Promise<LabConsumption> => {
    const response = await apiClient.post('/diagnostic/flow/consumption', payload);
    return response.data.data;
  },
};
