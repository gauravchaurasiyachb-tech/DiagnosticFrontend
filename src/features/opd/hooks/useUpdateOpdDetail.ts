import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { opdRegistrationService } from '../services/opdRegistrationService';
import type { ConsultantReassignRequest } from '../types/registration.types';

export const useAuditLog = (registrationId?: number) => {
  return useQuery({
    queryKey: ['opdRegistrations', registrationId, 'auditLog'],
    queryFn: () => opdRegistrationService.getAuditLog(registrationId as number),
    enabled: !!registrationId,
  });
};

export const useUpdateReferredBy = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, newReferredBy }: { id: number; newReferredBy: string }) =>
      opdRegistrationService.updateReferredBy(id, newReferredBy),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['opdRegistrations', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['opdRegistrations', variables.id, 'auditLog'] });
    },
  });
};

export const useReassignConsultant = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ConsultantReassignRequest }) =>
      opdRegistrationService.updateConsultant(id, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['opdRegistrations', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['opdRegistrations', variables.id, 'auditLog'] });
    },
  });
};
