import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  clinicalOrderService,
  consultationService,
  medicineAdviceService,
  vitalsService,
} from '../services/consultationService';
import type {
  ApprovalRequest,
  ClinicalOrderRequest,
  ConsultationRequest,
  MedicineAdviceRequest,
  VitalsEntryRequest,
} from '../types/consultation.types';

export const useConsultationByRegistration = (opdRegistrationId?: number) => {
  return useQuery({
    queryKey: ['consultations', 'byRegistration', opdRegistrationId],
    queryFn: () => consultationService.getByRegistration(opdRegistrationId as number),
    enabled: !!opdRegistrationId,
    retry: false,
  });
};

export const useConsultationHistory = (uhidId?: number) => {
  return useQuery({
    queryKey: ['consultations', 'history', uhidId],
    queryFn: () => consultationService.getHistory(uhidId as number),
    enabled: !!uhidId,
  });
};

export const useCreateConsultation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ConsultationRequest) => consultationService.create(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['consultations', 'byRegistration', data.opdRegistrationId] });
    },
  });
};

export const useUpdateConsultation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ConsultationRequest }) => consultationService.update(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['consultations', 'byRegistration', data.opdRegistrationId] });
    },
  });
};

export const useSetApproval = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ApprovalRequest }) => consultationService.setApproval(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['consultations', 'byRegistration', data.opdRegistrationId] });
    },
  });
};

export const useVitalsTimeline = (consultationId?: number) => {
  return useQuery({
    queryKey: ['consultations', consultationId, 'vitals'],
    queryFn: () => vitalsService.getTimeline(consultationId as number),
    enabled: !!consultationId,
  });
};

export const useRecordVitals = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ consultationId, data }: { consultationId: number; data: VitalsEntryRequest }) =>
      vitalsService.record(consultationId, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['consultations', variables.consultationId, 'vitals'] });
    },
  });
};

export const useMedicineAdvice = (consultationId?: number) => {
  return useQuery({
    queryKey: ['consultations', consultationId, 'medicineAdvice'],
    queryFn: () => medicineAdviceService.list(consultationId as number),
    enabled: !!consultationId,
  });
};

export const useSaveMedicineAdvice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ consultationId, data }: { consultationId: number; data: MedicineAdviceRequest[] }) =>
      medicineAdviceService.saveAll(consultationId, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['consultations', variables.consultationId, 'medicineAdvice'] });
    },
  });
};

export const useClinicalOrders = (consultationId?: number) => {
  return useQuery({
    queryKey: ['consultations', consultationId, 'orders'],
    queryFn: () => clinicalOrderService.list(consultationId as number),
    enabled: !!consultationId,
  });
};

export const useSaveClinicalOrders = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ consultationId, data }: { consultationId: number; data: ClinicalOrderRequest[] }) =>
      clinicalOrderService.saveAll(consultationId, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['consultations', variables.consultationId, 'orders'] });
    },
  });
};
