import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { appointmentConfigService } from '../services/appointmentConfigService';
import type { DeleteTokensRequest } from '../types/appointment.types';

export const useBlockableSlots = (siteId: string, consultantId?: number, date?: string) => {
  return useQuery({
    queryKey: ['appointmentConfig', 'blockableSlots', siteId, consultantId, date],
    queryFn: () => appointmentConfigService.getBlockableSlots(siteId, consultantId as number, date as string),
    enabled: !!siteId && !!consultantId && !!date,
  });
};

export const useChangeSlotStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slotId, block }: { slotId: number; block: boolean }) => appointmentConfigService.changeStatus(slotId, block),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointmentConfig', 'blockableSlots'] });
      queryClient.invalidateQueries({ queryKey: ['appointments', 'slots'] });
    },
  });
};

export const useDeleteUnusedTokens = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: DeleteTokensRequest) => appointmentConfigService.deleteUnusedTokens(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointmentConfig', 'blockableSlots'] });
      queryClient.invalidateQueries({ queryKey: ['appointments', 'slots'] });
    },
  });
};
