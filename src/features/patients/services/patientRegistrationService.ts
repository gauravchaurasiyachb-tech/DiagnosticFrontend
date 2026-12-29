import apiClient from '../../../shared/services/apiClient'

export type PatientCareType = 'IPD' | 'OPD' | 'EMERGENCY'
export interface PatientRegistration {
  id: number; registrationNumber: string; siteId: string; financialYear: string
  registrationType: PatientCareType; uhidId?: number; uhidNumber?: string
  uhidLinkedExisting?: boolean; firstName: string; lastName?: string
  gender: 'MALE' | 'FEMALE' | 'OTHER'; dateOfBirth?: string; mobile?: string; email?: string
  guardianName?: string; emergencyContactName?: string; emergencyContactMobile?: string
  address?: string; city?: string; pincode?: string; registrationDateTime: string
  department?: string; consultantName?: string; chiefComplaint?: string
  admissionReason?: string; ward?: string; bed?: string; triageLevel?: string; referredBy?: string
  isDiscarded: boolean; discardReason?: string
}
export type PatientRegistrationPayload = Omit<PatientRegistration, 'id' | 'registrationNumber' | 'isDiscarded' | 'discardReason'>

export const patientRegistrationService = {
  search: async (siteId: string): Promise<{ content: PatientRegistration[] }> => {
    const response = await apiClient.get('/patients/registrations', { params: { siteId, includeDiscarded: true, page: 0, size: 100 } })
    return response.data.data
  },
  create: async (payload: PatientRegistrationPayload): Promise<PatientRegistration> => {
    const response = await apiClient.post('/patients/registrations', payload)
    return response.data.data
  },
  update: async (id: number, payload: PatientRegistrationPayload): Promise<PatientRegistration> => {
    const response = await apiClient.put('/patients/registrations/' + id, payload)
    return response.data.data
  },
  discard: async (id: number, reason: string): Promise<PatientRegistration> => {
    const response = await apiClient.delete('/patients/registrations/' + id, { data: { reason } })
    return response.data.data
  },
}
