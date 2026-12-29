import apiClient from '../../../shared/services/apiClient'
import type {
  Uhid,
  UhidRequest,
  UhidSearchParams,
  PagedResponse,
} from '../types/uhid.types'

export const uhidService = {
  search: async (params: UhidSearchParams): Promise<PagedResponse<Uhid>> => {
    const response = await apiClient.get('/patients/uhid/search', {
      params: {
        siteId: params.siteId,
        query: params.query || '',
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
    })
    return response.data.data
  },

  searchFromApi: async (params: UhidSearchParams): Promise<PagedResponse<Uhid>> => {
    console.info('[UHID Service] searchFromApi; source=API')
    const response = await apiClient.get('/patients/uhid/search', {
      params: {
        siteId: params.siteId,
        query: params.query || '',
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
    })
    return response.data.data
  },

  getById: async (id: number): Promise<Uhid> => {
    const response = await apiClient.get(`/patients/uhid/${id}`)
    return response.data.data
  },

  create: async (data: UhidRequest): Promise<Uhid> => {
    const response = await apiClient.post('/patients/uhid', data)
    return response.data.data
  },

  getByNumber: async (uhidNumber: string): Promise<Uhid> => {
    const response = await apiClient.get(`/patients/uhid/number/${uhidNumber}`)
    return response.data.data
  },
}