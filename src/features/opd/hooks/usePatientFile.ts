import { useQuery } from '@tanstack/react-query';
import { patientFileService } from '../services/patientFileService';

export const usePatientFile = (uhidId?: number) => {
  return useQuery({
    queryKey: ['patientFile', uhidId],
    queryFn: () => patientFileService.getByUhid(uhidId as number),
    enabled: !!uhidId,
  });
};
