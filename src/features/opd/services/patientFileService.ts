import apiClient from '../../../shared/services/apiClient';
import type { PatientFileResponse } from '../types/registration.types';

export const patientFileService = {
  getByUhid: async (uhidId: number): Promise<PatientFileResponse> => {
    const response = await apiClient.get(`/patients/uhid/${uhidId}/patient-file`);
    return response.data.data;
  },
};
