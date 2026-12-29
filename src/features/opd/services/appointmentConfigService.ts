import apiClient from '../../../shared/services/apiClient';
import type { AppointmentSlotResponse, DeleteTokensRequest } from '../types/appointment.types';

export const appointmentConfigService = {
  getBlockableSlots: async (siteId: string, consultantId: number, date: string): Promise<AppointmentSlotResponse[]> => {
    const response = await apiClient.get('/appointments/config/blockable-slots', { params: { siteId, consultantId, date } });
    return response.data.data;
  },

  changeStatus: async (slotId: number, block: boolean): Promise<AppointmentSlotResponse> => {
    const response = await apiClient.patch(`/appointments/config/slots/${slotId}/status`, { block });
    return response.data.data;
  },

  deleteUnusedTokens: async (data: DeleteTokensRequest): Promise<number> => {
    const response = await apiClient.post('/appointments/config/delete-unused-tokens', data);
    return response.data.data;
  },
};
