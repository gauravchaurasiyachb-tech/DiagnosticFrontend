import apiClient from '../../../shared/services/apiClient';
import {
  DiagnosticTest,
  DiagnosticTestRequest,
} from '../types/lab.types';

// Master Interfaces
export interface MasterDefinition {
  id: number;
  masterKey: string;
  masterName: string;
  description?: string;
  isActive: boolean;
}

export interface MasterValue {
  id: number;
  code?: string;
  name: string;
  shortName?: string;
  description?: string;
  numericCode?: string;
  printSerialNo?: number;
  taxPercent?: number;
  rateEditable?: boolean;
  nightCharge?: boolean;
  parentId?: number;
  parentName?: string;
  isActive: boolean;
}

export interface CreateMasterRequest {
  masterKey: string;
  masterName: string;
  description?: string;
}

export interface MasterValueRequest {
  name: string;
  shortName?: string;
  description?: string;
  numericCode?: string;
  printSerialNo?: number;
  taxPercent?: number;
  rateEditable?: boolean;
  nightCharge?: boolean;
  parentId?: number;
  isActive?: boolean;
}

export const diagnosticTestService = {

  // =====================================
  // TEST MASTER APIs
  // =====================================

  // GET: /diagnostic/tests
  list: async (): Promise<DiagnosticTest[]> => {
    const response = await apiClient.get('/diagnostic/tests');
    return response.data.data;
  },

  // POST: /diagnostic/tests
  create: async (data: DiagnosticTestRequest): Promise<DiagnosticTest> => {
    const response = await apiClient.post('/diagnostic/tests', data);
    return response.data.data;
  },

  // PUT: /diagnostic/tests/{id}
  update: async (
    id: number,
    data: DiagnosticTestRequest
  ): Promise<DiagnosticTest> => {
    const response = await apiClient.put(`/diagnostic/tests/${id}`, data);
    return response.data.data;
  },

  // DELETE: /diagnostic/tests/{id}
  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`/diagnostic/tests/${id}`);
  },


  // =====================================
  // MASTER DEFINITION APIs
  // =====================================

  // GET: /diagnostic/masters
  listMasters: async (): Promise<MasterDefinition[]> => {
    const response = await apiClient.get('/diagnostic/masters');
    return response.data.data;
  },

  // POST: /diagnostic/masters
  createMasterDefinition: async (
    data: CreateMasterRequest
  ): Promise<MasterDefinition> => {
    const response = await apiClient.post('/diagnostic/masters', data);
    return response.data.data;
  },


  // =====================================
  // MASTER VALUES APIs
  // =====================================

  // GET: /diagnostic/masters/{masterKey}/values
  listMasterValues: async (
    masterKey: string
  ): Promise<MasterValue[]> => {
    const response = await apiClient.get(
      `/diagnostic/masters/${encodeURIComponent(masterKey)}/values`
    );

    return response.data.data;
  },

  // POST: /diagnostic/masters/{masterKey}/values
  createMasterValue: async (
    masterKey: string,
    data: MasterValueRequest
  ): Promise<MasterValue> => {
    const response = await apiClient.post(
      `/diagnostic/masters/${encodeURIComponent(masterKey)}/values`,
      data
    );

    return response.data.data;
  },

  // PUT: /diagnostic/masters/{masterKey}/values/{id}
  updateMasterValue: async (
    masterKey: string,
    id: number,
    data: MasterValueRequest
  ): Promise<MasterValue> => {
    const response = await apiClient.put(
      `/diagnostic/masters/${encodeURIComponent(masterKey)}/values/${id}`,
      data
    );

    return response.data.data;
  },

  // PATCH: /diagnostic/masters/{masterKey}/values/{id}/status
  updateMasterValueStatus: async (
    masterKey: string,
    id: number,
    isActive: boolean
  ): Promise<MasterValue> => {
    const response = await apiClient.patch(
      `/diagnostic/masters/${encodeURIComponent(masterKey)}/values/${id}/status`,
      { isActive }
    );

    return response.data.data;
  },

};