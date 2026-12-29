import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { certificateService } from '../services/certificateService';
import type { CertificateRequest } from '../types/certificate.types';

export const useCertificatesForRegistration = (opdRegistrationId?: number) => {
  return useQuery({
    queryKey: ['certificates', 'registration', opdRegistrationId],
    queryFn: () => certificateService.listForRegistration(opdRegistrationId as number),
    enabled: !!opdRegistrationId,
  });
};

export const useCertificatesForPatient = (uhidId?: number) => {
  return useQuery({
    queryKey: ['certificates', 'patient', uhidId],
    queryFn: () => certificateService.listForPatient(uhidId as number),
    enabled: !!uhidId,
  });
};

export const useCreateCertificate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CertificateRequest) => certificateService.create(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['certificates', 'registration', data.opdRegistrationId] });
      queryClient.invalidateQueries({ queryKey: ['certificates', 'patient', data.uhidId] });
    },
  });
};

export const useDiscardCertificate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => certificateService.discard(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['certificates'] });
    },
  });
};
