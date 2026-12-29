import { useQuery } from '@tanstack/react-query';
import { organizationService } from '../services/organizationService';
import { useDebounce } from './useDebounce';

export const useOrganizationSearch = (query: string, isTpa?: boolean) => {
  const debouncedQuery = useDebounce(query, 400);

  return useQuery({
    queryKey: ['organizations', 'search', debouncedQuery, isTpa],
    queryFn: () => organizationService.search(debouncedQuery, isTpa),
    enabled: debouncedQuery.length >= 1,
    staleTime: 5 * 60 * 1000,
  });
};
