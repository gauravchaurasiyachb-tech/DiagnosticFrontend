import apiClient from '../../../shared/services/apiClient';
import type {
  ConsultantLeaveRequest,
  ConsultantShiftRequest,
  ConsultantShiftResponse,
} from '../types/appointment.types';

export const consultantShiftService = {
  create: async (data: ConsultantShiftRequest): Promise<ConsultantShiftResponse> => {
    const response = await apiClient.post('/appointments/shifts', data);
    return response.data.data;
  },
};

export const consultantLeaveService = {
  create: async (data: ConsultantLeaveRequest): Promise<void> => {
    await apiClient.post('/appointments/leaves', data);
  },
};
