import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { uhidService } from '../services/uhidService';
import { useDebounce } from './useDebounce';
import type { UhidApprovalRequest, UhidRequest } from '../types/registration.types';

export const useUhidSearch = (siteId: string, query: string) => {
  const debouncedQuery = useDebounce(query, 500);

  return useQuery({
    queryKey: ['uhid', 'search', siteId, debouncedQuery],
    queryFn: () => uhidService.search(siteId, debouncedQuery),
    enabled: !!siteId && debouncedQuery.length >= 2,
    staleTime: 2 * 60 * 1000,
  });
};

export const useUhidById = (id?: number) => {
  return useQuery({
    queryKey: ['uhid', id],
    queryFn: () => uhidService.getById(id as number),
    enabled: !!id,
  });
};

export const useUhidByNumber = (uhidNumber?: string) => {
  return useQuery({
    queryKey: ['uhid', 'number', uhidNumber],
    queryFn: () => uhidService.getByNumber(uhidNumber as string),
    enabled: !!uhidNumber,
  });
};

export const useCreateUhid = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UhidRequest) => uhidService.create(data),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['uhid'] }),
        queryClient.invalidateQueries({ queryKey: ['uhids'], refetchType: 'all' }),
      ]);
    },
  });
};

export const useUpdateUhid = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UhidRequest }) => uhidService.update(id, data),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['uhid'] }),
        queryClient.invalidateQueries({ queryKey: ['uhid', variables.id] }),
        queryClient.invalidateQueries({ queryKey: ['uhids'], refetchType: 'all' }),
      ]);
    },
  });
};

export const useDiscardUhid = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => uhidService.discard(id, reason),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['uhid'] }),
        queryClient.invalidateQueries({ queryKey: ['uhids'], refetchType: 'all' }),
      ]);
    },
  });
};

export const useApproveUhid = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UhidApprovalRequest }) => uhidService.approve(id, data),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['uhid'] }),
        queryClient.invalidateQueries({ queryKey: ['uhid', variables.id] }),
        queryClient.invalidateQueries({ queryKey: ['uhids'], refetchType: 'all' }),
      ]);
    },
  });
};
