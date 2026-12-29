import apiClient from '../../../shared/services/apiClient'
import type { HospitalSite } from '../store/appContextStore'

export interface ContextOptions {
  sites: HospitalSite[]
  financialYears: string[]
}

export const contextService = {
  getOptions: async (): Promise<ContextOptions> => {
    const response = await apiClient.get('/auth/context-options')
    return response.data.data
  },
}