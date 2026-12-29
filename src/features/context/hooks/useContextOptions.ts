import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../../auth/store/authStore'
import { contextService } from '../services/contextService'
import type { HospitalSite } from '../store/appContextStore'

// Shown only while nothing is selected and the list has not loaded yet.
export const EMPTY_SITE: HospitalSite = { id: '', name: 'Select site', code: '', city: '', type: '' }

export function useContextOptions() {
  const userId = useAuthStore((state) => state.user?.id)
  return useQuery({
    queryKey: ['context-options', userId],
    queryFn: contextService.getOptions,
    staleTime: 5 * 60_000,
  })
}