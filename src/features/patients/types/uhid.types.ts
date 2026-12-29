export type Gender = 'MALE' | 'FEMALE' | 'OTHER'
export type UhidStatus = 'PENDING' | 'ACTIVE' | 'DISCARDED'
export type MaritalStatus = 'SINGLE' | 'MARRIED' | 'DIVORCED' | 'WIDOWED'
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-'
export type IdType = 'AADHAAR' | 'PAN' | 'VOTER' | 'PASSPORT' | 'DL'
export type EmpanelmentType = 'CASH' | 'INSURANCE' | 'CORPORATE'
export type GuardianRelation = 'FATHER' | 'MOTHER' | 'SPOUSE' | 'GUARDIAN'

export interface Uhid {
  id: number
  uhidNumber: string
  siteId: string
  registrationDate: string

  // ABHA
  abhaNumber?: string
  abhaAddress?: string

  // Name
  firstName: string
  middleName?: string
  lastName?: string
  guardianName?: string
  guardianRelation?: GuardianRelation

  // Contact
  mobile: string
  email?: string
  emergencyContactName?: string
  emergencyContactMobile?: string
  emergencyContactRelation?: string

  // Demographics
  gender: Gender
  maritalStatus?: MaritalStatus
  dob?: string
  age?: number
  bloodGroup?: BloodGroup
  nationality?: string
  religion?: string
  caste?: string

  // ID
  idType?: IdType
  idNumber?: string

  // Address
  address?: string
  area?: string
  city?: string
  state?: string
  pincode?: string
  permanentAddress?: string

  // Clinical
  allergy?: string
  hypertension?: boolean
  diabetic?: boolean
  remark?: string

  // Empanelment
  empanelment?: EmpanelmentType
  insuranceCompany?: string
  corporateEmployee?: string
  holderName?: string
  policyNumber?: string
  relationship?: string
  rankNo?: string
  amount?: number
  netAmount?: number

  status: UhidStatus
  createdAt: string
  updatedAt: string
}

export interface UhidRequest {
  siteId: string
  financialYear: string
  organizationId?: number
  firstName: string
  middleName?: string
  lastName?: string
  guardianName?: string
  guardianRelation?: GuardianRelation
  mobile: string
  email?: string
  emergencyContactName?: string
  emergencyContactMobile?: string
  emergencyContactRelation?: string
  gender: Gender
  maritalStatus?: MaritalStatus
  dob?: string
  bloodGroup?: BloodGroup | string
  nationality?: string
  religion?: string
  caste?: string
  idType?: IdType
  idNumber?: string
  idProofType?: string
  idProofNumber?: string
  address?: string
  addressLine?: string
  area?: string
  city?: string
  state?: string
  pincode?: string
  permanentAddress?: string
  permanentAddressLine?: string
  allergy?: string
  allergies?: string[]
  hypertension?: boolean
  diabetic?: boolean
  remark?: string
  empanelment?: EmpanelmentType
  insuranceCompany?: string
  corporateEmployee?: string
  holderName?: string
  policyNumber?: string
  relationship?: string
  rankNo?: string
  amount?: number
  netAmount?: number
  tpaHolderName?: string
  tpaPolicyNumber?: string
  tpaRelationship?: string
  isCommercial?: boolean
  commercialAmount?: number
  abhaNumber?: string
  abhaAddress?: string
}

export interface UhidSearchParams {
  siteId: string
  query?: string
  page?: number
  size?: number
}

export interface PagedResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  first?: boolean
  last?: boolean
}