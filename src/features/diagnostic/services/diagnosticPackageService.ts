import apiClient from '../../../shared/services/apiClient';

export type PackageNature = 'PANEL' | 'PACKAGE';

export interface DiagnosticPackageTest {
  code: string;
  name: string;
  price: number;
}

export interface DiagnosticPackage {
  id: number;
  code: string;
  name: string;
  shortName?: string;
  nature: PackageNature;
  price: number;
  isActive: boolean;
  tests: DiagnosticPackageTest[];
}

export interface DiagnosticPackageRequest {
  name: string;
  shortName?: string;
  nature: PackageNature;
  price: number;
  testCodes: string[];
  isActive?: boolean;
}

export const diagnosticPackageService = {
  list: async (): Promise<DiagnosticPackage[]> => {
    const response = await apiClient.get('/diagnostic/packages');
    return response.data.data;
  },
  create: async (payload: DiagnosticPackageRequest): Promise<DiagnosticPackage> => {
    const response = await apiClient.post('/diagnostic/packages', payload);
    return response.data.data;
  },
  update: async (id: number, payload: DiagnosticPackageRequest): Promise<DiagnosticPackage> => {
    const response = await apiClient.put(`/diagnostic/packages/${id}`, payload);
    return response.data.data;
  },
  updateStatus: async (id: number, isActive: boolean): Promise<DiagnosticPackage> => {
    const response = await apiClient.patch(`/diagnostic/packages/${id}/status`, { isActive });
    return response.data.data;
  },
};
