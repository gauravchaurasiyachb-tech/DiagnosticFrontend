import apiClient from '../../../shared/services/apiClient';
import { Patient, PatientRegistrationRequest } from '../types/lab.types';

export const patientService = {
  register: async (data: PatientRegistrationRequest): Promise<Patient> => {
    const response = await apiClient.post('/diagnostic/patients', data);
    return response.data.data;
  },

  search: async (query: string): Promise<Patient[]> => {
    const response = await apiClient.get('/diagnostic/patients/search', {
      params: { query, limit: 20 }
    });
    return response.data.data;
  },

  getByUhid: async (uhid: string): Promise<Patient> => {
    const response = await apiClient.get(`/diagnostic/patients/${uhid}`);
    return response.data.data;
  },

  validateUhid: async (uhid: string): Promise<boolean> => {
    try {
      const response = await apiClient.get(`/diagnostic/patients/${uhid}/validate`);
      return response.data.data === true;
    } catch {
      return false;
    }
  }
};
