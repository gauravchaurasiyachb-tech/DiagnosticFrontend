import { useQuery } from '@tanstack/react-query';
import { patientService } from '../services/patientService';
import { useDebounce } from './useDebounce';
import { Patient } from '../types/lab.types';

export const usePatientSearch = (query: string) => {
  const debouncedQuery = useDebounce(query, 500);

  return useQuery<Patient[]>({
    queryKey: ['patients', 'search', debouncedQuery],
    queryFn: () => patientService.search(debouncedQuery),
    enabled: debouncedQuery.length >= 2,
    staleTime: 5 * 60 * 1000,
  });
};

export const usePatientByUhid = (uhid: string) => {
  return useQuery<Patient>({
    queryKey: ['patients', uhid],
    queryFn: () => patientService.getByUhid(uhid),
    enabled: !!uhid,
    staleTime: 10 * 60 * 1000,
  });
};
