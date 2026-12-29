import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { estimateService } from '../services/estimateService';
import type { EstimateRequest } from '../types/billing.types';

export const useEstimateSearch = (siteId: string, uhidId?: number) => {
  return useQuery({
    queryKey: ['estimates', 'search', siteId, uhidId],
    queryFn: () => estimateService.search(siteId, uhidId as number),
    enabled: !!siteId && !!uhidId,
  });
};

export const useEstimate = (id?: number) => {
  return useQuery({
    queryKey: ['estimates', id],
    queryFn: () => estimateService.getById(id as number),
    enabled: !!id,
  });
};

export const useCreateEstimate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: EstimateRequest) => estimateService.create(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['estimates', 'search', data.uhidId] });
    },
  });
};

export const useDiscardEstimate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => estimateService.discard(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['estimates'] });
    },
  });
};
