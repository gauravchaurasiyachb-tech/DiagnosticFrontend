import apiClient from '../../../shared/services/apiClient';

export interface LookupOptions {
  genders: string[];
  bloodGroups: string[];
  maritalStatuses: string[];
  idProofTypes: string[];
  patientClasses: string[];
  priorities: string[];
  referredTypes: string[];
  paymentModes: string[];
  registrationCategories: string[];
}

export const lookupService = {
  getEnumLookups: async (): Promise<LookupOptions> => {
    const response = await apiClient.get('/patients/lookups/enums');
    return response.data.data;
  },
};
