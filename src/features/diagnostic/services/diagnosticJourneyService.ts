import apiClient from '../../../shared/services/apiClient';

export interface SheetRow {
  parameterName: string;
  unit?: string;
  referenceRange?: string;
  previousValue?: string;
  remarks?: string;
  criticalBand: boolean;
}

export const diagnosticJourneyService = {
  receive: async (orderNumber: string) => (await apiClient.post(`/diagnostic/journey/${encodeURIComponent(orderNumber)}/receive`)).data.data,
  group: async (orderNumber: string, text: string) => (await apiClient.post(`/diagnostic/journey/${encodeURIComponent(orderNumber)}/group`, { text })).data.data,
  sheet: async (orderNumber: string, testId: number): Promise<SheetRow[]> => (await apiClient.get(`/diagnostic/journey/${encodeURIComponent(orderNumber)}/tests/${testId}/sheet`)).data.data,
  manual: async (orderNumber: string, testId: number, technician: string, results: SheetRow[]) => (await apiClient.post(`/diagnostic/journey/${encodeURIComponent(orderNumber)}/tests/${testId}/manual`, {
    technician,
    results: results.map((row) => ({ parameterName: row.parameterName, value: (row as SheetRow & { value?: string }).value, unit: row.unit, referenceRange: row.referenceRange, remarks: row.remarks, isCritical: false })),
  })).data.data,
  machine: async (payload: { analyzer: string; sampleNumber: string; parameterName: string; value: string; unit?: string }) => (await apiClient.post('/diagnostic/journey/machine', payload)).data.data,
  accept: async (id: number) => (await apiClient.post(`/diagnostic/journey/machine/${id}/accept`)).data.data,
  ignore: async (id: number) => (await apiClient.post(`/diagnostic/journey/machine/${id}/ignore`)).data.data,
  approve: async (orderNumber: string, doctorInformed: boolean) => (await apiClient.post(`/diagnostic/journey/${encodeURIComponent(orderNumber)}/approve`, { doctorInformed })).data.data,
  sendBack: async (orderNumber: string) => (await apiClient.post(`/diagnostic/journey/${encodeURIComponent(orderNumber)}/send-back`)).data.data,
  handover: async (orderNumber: string, text: string) => (await apiClient.post(`/diagnostic/journey/${encodeURIComponent(orderNumber)}/handover`, { text })).data.data,
  acceptStudy: async (orderNumber: string) => (await apiClient.post(`/diagnostic/journey/${encodeURIComponent(orderNumber)}/radiology/accept`)).data.data,
  radiologyReport: async (orderNumber: string, testId: number, text: string) => (await apiClient.post(`/diagnostic/journey/${encodeURIComponent(orderNumber)}/tests/${testId}/radiology-report`, { text })).data.data,
  addRange: async (parameterId: number, payload: { sex: string; ageFromYears: number; ageToYears: number; referenceRange: string; criticalLow?: number; criticalHigh?: number }) => (await apiClient.post(`/diagnostic/journey/parameters/${parameterId}/ranges`, payload)).data.data,
  addRate: async (packageCode: string, payload: { organizationName?: string; effectiveFrom: string; effectiveTo?: string; price: number }) => (await apiClient.post(`/diagnostic/journey/packages/${encodeURIComponent(packageCode)}/rates`, payload)).data.data,
  views: async () => (await apiClient.get('/diagnostic/journey/views')).data.data as { pending: ViewRow[]; critical: ViewRow[]; tat: TatRow[]; outsource: ViewRow[] },
  inbox: async () => (await apiClient.get('/diagnostic/machine')).data.data as Array<{ id: number; analyzer: string; sampleNumber?: string; orderNumber: string; parameterName: string; value: string; status: string }>,
};

export interface ViewRow { orderNumber: string; patientName?: string; testName: string; detail: string; place?: string }
export interface TatRow { orderNumber: string; patientName?: string; hours: number; approved: boolean }
