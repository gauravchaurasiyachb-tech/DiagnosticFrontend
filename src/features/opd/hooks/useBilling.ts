import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { receiptService, serviceChargeService } from '../services/billingService';
import type { DiscountRequest, ReceiptRequest, ServiceChargeRequest } from '../types/billing.types';

export const useServiceCharges = (opdRegistrationId?: number) => {
  return useQuery({
    queryKey: ['billing', 'charges', opdRegistrationId],
    queryFn: () => serviceChargeService.listForRegistration(opdRegistrationId as number),
    enabled: !!opdRegistrationId,
  });
};

export const useCreateServiceCharge = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ServiceChargeRequest) => serviceChargeService.create(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['billing', 'charges', data.opdRegistrationId] });
      queryClient.invalidateQueries({ queryKey: ['billing', 'balance', data.opdRegistrationId] });
    },
  });
};

export const useAddDiscount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ chargeId, data }: { chargeId: number; data: DiscountRequest }) =>
      serviceChargeService.addDiscount(chargeId, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['billing', 'charges', data.opdRegistrationId] });
      queryClient.invalidateQueries({ queryKey: ['billing', 'balance', data.opdRegistrationId] });
    },
  });
};

export const useCancelServiceCharge = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ chargeId, reason }: { chargeId: number; reason: string }) => serviceChargeService.cancel(chargeId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing', 'charges'] });
      queryClient.invalidateQueries({ queryKey: ['billing', 'balance'] });
    },
  });
};

export const useRegistrationBalance = (opdRegistrationId?: number) => {
  return useQuery({
    queryKey: ['billing', 'balance', opdRegistrationId],
    queryFn: () => receiptService.getBalance(opdRegistrationId as number),
    enabled: !!opdRegistrationId,
  });
};

export const useReceipts = (opdRegistrationId?: number) => {
  return useQuery({
    queryKey: ['billing', 'receipts', opdRegistrationId],
    queryFn: () => receiptService.listForRegistration(opdRegistrationId as number),
    enabled: !!opdRegistrationId,
  });
};

export const useCreateReceipt = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ReceiptRequest) => receiptService.createReceipt(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['billing', 'receipts', data.opdRegistrationId] });
      queryClient.invalidateQueries({ queryKey: ['billing', 'balance', data.opdRegistrationId] });
    },
  });
};

export const useCreateRefund = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ReceiptRequest) => receiptService.createRefund(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['billing', 'receipts', data.opdRegistrationId] });
      queryClient.invalidateQueries({ queryKey: ['billing', 'balance', data.opdRegistrationId] });
    },
  });
};

export const useDiscardReceipt = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => receiptService.discard(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing', 'receipts'] });
      queryClient.invalidateQueries({ queryKey: ['billing', 'balance'] });
    },
  });
};
