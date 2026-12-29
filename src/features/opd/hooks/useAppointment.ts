import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { appointmentService } from '../services/appointmentService';
import type { BookSlotRequest, CancelSlotRequest, GenerateListRequest } from '../types/appointment.types';

export const useServerDate = () => {
  return useQuery({
    queryKey: ['appointments', 'serverDate'],
    queryFn: () => appointmentService.getServerDate(),
    staleTime: 60 * 60 * 1000,
  });
};

export const useConsultants = (siteId: string, date: string) => {
  return useQuery({
    queryKey: ['appointments', 'consultants', siteId, date],
    queryFn: () => appointmentService.getConsultants(siteId, date),
    enabled: !!siteId && !!date,
  });
};

export const useSchedule = (siteId: string, consultantId?: number, anchorDate?: string) => {
  return useQuery({
    queryKey: ['appointments', 'schedule', siteId, consultantId, anchorDate],
    queryFn: () => appointmentService.getSchedule(siteId, consultantId as number, anchorDate as string),
    enabled: !!siteId && !!consultantId && !!anchorDate,
  });
};

export const useSlots = (siteId: string, consultantId?: number, dates?: string[], vacantOnly = false) => {
  return useQuery({
    queryKey: ['appointments', 'slots', siteId, consultantId, dates, vacantOnly],
    queryFn: () => appointmentService.getSlots(siteId, consultantId as number, dates as string[], vacantOnly),
    enabled: !!siteId && !!consultantId && !!dates && dates.length > 0,
  });
};

export const useGenerateList = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: GenerateListRequest) => appointmentService.generateList(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments', 'slots'] });
    },
  });
};

export const useBookSlot = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slotId, data }: { slotId: number; data: BookSlotRequest }) => appointmentService.bookSlot(slotId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments', 'slots'] });
    },
  });
};

export const useCancelSlot = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slotId, data }: { slotId: number; data: CancelSlotRequest }) => appointmentService.cancelSlot(slotId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments', 'slots'] });
    },
  });
};
