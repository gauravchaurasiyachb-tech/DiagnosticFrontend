import apiClient from '../../../shared/services/apiClient';
import type {
  AppointmentSlotResponse,
  BookSlotRequest,
  CancelSlotRequest,
  ConsultantOption,
  GenerateListRequest,
  ScheduleDateResponse,
} from '../types/appointment.types';

export const appointmentService = {
  getServerDate: async (): Promise<string> => {
    const response = await apiClient.get('/appointments/server-date');
    return response.data.data;
  },

  getConsultants: async (siteId: string, date: string): Promise<ConsultantOption[]> => {
    const response = await apiClient.get('/appointments/consultants', { params: { siteId, date } });
    return response.data.data;
  },

  getSchedule: async (siteId: string, consultantId: number, anchorDate: string): Promise<ScheduleDateResponse[]> => {
    const response = await apiClient.get('/appointments/schedule', { params: { siteId, consultantId, anchorDate } });
    return response.data.data;
  },

  getSlots: async (siteId: string, consultantId: number, dates: string[], vacantOnly = false): Promise<AppointmentSlotResponse[]> => {
    const response = await apiClient.get('/appointments/slots', {
      params: { siteId, consultantId, dates, vacantOnly },
      paramsSerializer: { indexes: null },
    });
    return response.data.data;
  },

  generateList: async (data: GenerateListRequest): Promise<AppointmentSlotResponse[]> => {
    const response = await apiClient.post('/appointments/generate-list', data);
    return response.data.data;
  },

  bookSlot: async (slotId: number, data: BookSlotRequest): Promise<AppointmentSlotResponse> => {
    const response = await apiClient.post(`/appointments/slots/${slotId}/book`, data);
    return response.data.data;
  },

  cancelSlot: async (slotId: number, data: CancelSlotRequest): Promise<AppointmentSlotResponse> => {
    const response = await apiClient.post(`/appointments/slots/${slotId}/cancel`, data);
    return response.data.data;
  },
};
