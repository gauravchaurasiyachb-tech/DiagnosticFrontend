import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { advanceService } from '../services/advanceService';
import type { AdvanceTransactionRequest, PatientAdvanceRequest } from '../types/billing.types';

export const usePatientAdvances = (uhidId?: number) => {
  return useQuery({
    queryKey: ['advances', uhidId],
    queryFn: () => advanceService.getByUhid(uhidId as number),
    enabled: !!uhidId,
  });
};

export const useCreateAdvanceCard = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: PatientAdvanceRequest) => advanceService.createCard(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['advances', data.uhidId] });
    },
  });
};

export const useDepositAdvance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ cardId, data }: { cardId: number; data: AdvanceTransactionRequest }) => advanceService.deposit(cardId, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['advances', data.uhidId] });
    },
  });
};

export const useRefundAdvance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ cardId, data }: { cardId: number; data: AdvanceTransactionRequest }) => advanceService.refund(cardId, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['advances', data.uhidId] });
    },
  });
};
