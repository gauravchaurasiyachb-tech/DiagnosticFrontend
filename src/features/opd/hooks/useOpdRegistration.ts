import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { opdRegistrationService } from '../services/opdRegistrationService';
import type { OpdRegistrationRequest } from '../types/registration.types';

export const useOpdRegistration = (id?: number) => {
  return useQuery({
    queryKey: ['opdRegistrations', id],
    queryFn: () => opdRegistrationService.getById(id as number),
    enabled: !!id,
  });
};

export const useOpdRegistrationByNumber = (registrationNumber?: string) => {
  return useQuery({
    queryKey: ['opdRegistrations', 'number', registrationNumber],
    queryFn: () => opdRegistrationService.getByNumber(registrationNumber as string),
    enabled: !!registrationNumber,
  });
};

export const useOpdRegistrationSearch = (params: {
  siteId: string;
  uhidId?: number;
  fromDate?: string;
  toDate?: string;
  page?: number;
  size?: number;
}) => {
  return useQuery({
    queryKey: ['opdRegistrations', 'search', params],
    queryFn: () => opdRegistrationService.search(params),
    enabled: !!params.siteId,
  });
};

export const useCreateOpdRegistration = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: OpdRegistrationRequest) => opdRegistrationService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opdRegistrations'] });
    },
  });
};

export const useUpdateOpdRegistration = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: OpdRegistrationRequest }) =>
      opdRegistrationService.update(id, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['opdRegistrations'] });
      queryClient.invalidateQueries({ queryKey: ['opdRegistrations', variables.id] });
    },
  });
};

export const useDiscardOpdRegistration = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => opdRegistrationService.discard(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opdRegistrations'] });
    },
  });
};

export const useUpdateSpecialRemarks = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, specialRemarks }: { id: number; specialRemarks: string }) =>
      opdRegistrationService.updateSpecialRemarks(id, specialRemarks),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['opdRegistrations', variables.id] });
    },
  });
};
