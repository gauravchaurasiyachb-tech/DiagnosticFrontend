import { useMutation, useQueryClient } from '@tanstack/react-query';
import { consultantLeaveService, consultantShiftService } from '../services/consultantShiftService';
import type { ConsultantLeaveRequest, ConsultantShiftRequest } from '../types/appointment.types';

export const useCreateConsultantShift = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ConsultantShiftRequest) => consultantShiftService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments', 'consultants'] });
      queryClient.invalidateQueries({ queryKey: ['appointments', 'schedule'] });
    },
  });
};

export const useCreateConsultantLeave = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ConsultantLeaveRequest) => consultantLeaveService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments', 'schedule'] });
    },
  });
};
