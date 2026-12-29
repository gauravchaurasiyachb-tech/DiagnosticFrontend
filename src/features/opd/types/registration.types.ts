export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type BloodGroup =
  | 'A_POSITIVE'
  | 'A_NEGATIVE'
  | 'B_POSITIVE'
  | 'B_NEGATIVE'
  | 'AB_POSITIVE'
  | 'AB_NEGATIVE'
  | 'O_POSITIVE'
  | 'O_NEGATIVE'
  | 'UNKNOWN';
export type MaritalStatus = 'SINGLE' | 'MARRIED' | 'DIVORCED' | 'WIDOWED' | 'OTHER';
export type IdProofType = 'AADHAAR' | 'PAN' | 'PASSPORT' | 'VOTER_ID' | 'DRIVING_LICENSE' | 'OTHER';
export type PatientClassType = 'GENERAL' | 'VIP' | 'STAFF' | 'SENIOR_CITIZEN' | 'CORPORATE' | 'INSURANCE';
export type Priority = 'ROUTINE' | 'EMERGENCY' | 'VIP';
export type ReferredType = 'SELF' | 'DOCTOR' | 'AGENT';
export type PaymentMode = 'PAYMENT' | 'PARTIAL_PAYMENT' | 'CREDIT_TO_ORGANIZATION' | 'NO_PAYMENT';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'DECLINED';
export type RegistrationCategory =
  | 'OPD'
  | 'EMERGENCY_OPD'
  | 'DAY_CARE_CONSULTATION'
  | 'OPD_PACKAGE_BILLING'
  | 'OPD_OPENING_BILL_ENTRY';
export type AuditChangeType = 'REFERRED_BY_CHANGE' | 'CONSULTANT_CHANGE';

export interface UhidRequest {
  siteId: string;
  financialYear: string;
  prefix?: string;
  firstName: string;
  lastName?: string;
  guardianName?: string;
  guardianRelation?: string;
  gender: Gender;
  dob?: string;
  ageYears?: number;
  ageMonths?: number;
  ageDays?: number;
  mobile: string;
  email?: string;
  addressLine?: string;
  area?: string;
  city?: string;
  pincode?: string;
  sameAsCorrespondence?: boolean;
  permanentAddressLine?: string;
  permanentArea?: string;
  permanentCity?: string;
  permanentPincode?: string;
  idProofType?: IdProofType;
  idProofNumber?: string;
  occupation?: string;
  religion?: string;
  caste?: string;
  bloodGroup?: BloodGroup;
  maritalStatus?: MaritalStatus;
  nationality?: string;
  passportNumber?: string;
  passportExpiryDate?: string;
  visaNumber?: string;
  visaExpiryDate?: string;
  emergencyContactName?: string;
  emergencyContactCountryCode?: string;
  emergencyContactMobile?: string;
  patientClass?: PatientClassType;
  organizationId: number;
  tpaHolderName?: string;
  tpaPolicyNumber?: string;
  tpaRelationship?: string;
  abhaNumber?: string;
  abhaAddress?: string;
  abhaMobile?: string;
  hypertension?: boolean;
  diabetic?: boolean;
  photoUrl?: string;
  isCommercial?: boolean;
  commercialAmount?: number;
  allergies?: string[];
}

export interface UhidResponse {
  id: number;
  uhidNumber: string;
  siteId: string;
  financialYear: string;
  firstName: string;
  lastName?: string;
  fullName: string;
  guardianName?: string;
  guardianRelation?: string;
  gender: Gender;
  dob?: string;
  ageYears?: number;
  ageMonths?: number;
  ageDays?: number;
  mobile: string;
  email?: string;
  addressLine?: string;
  area?: string;
  city?: string;
  pincode?: string;
  idProofType?: IdProofType;
  idProofNumber?: string;
  occupation?: string;
  religion?: string;
  caste?: string;
  bloodGroup?: BloodGroup;
  maritalStatus?: MaritalStatus;
  nationality?: string;
  emergencyContactName?: string;
  emergencyContactCountryCode?: string;
  emergencyContactMobile?: string;
  patientClass?: PatientClassType;
  organizationId?: number;
  organizationName?: string;
  organizationIsTpa?: boolean;
  tpaHolderName?: string;
  tpaPolicyNumber?: string;
  tpaRelationship?: string;
  abhaNumber?: string;
  abhaAddress?: string;
  abhaMobile?: string;
  photoUrl?: string;
  isCommercial: boolean;
  commercialAmount?: number;
  approvalStatus: ApprovalStatus;
  approvedByUserId?: number;
  approvedAt?: string;
  isCancelled: boolean;
  createdAt: string;
  updatedAt: string;
  allergies: string[];
}

export interface UhidApprovalRequest {
  approved: boolean;
  remarks?: string;
}

export interface OpdRegistrationRequest {
  siteId: string;
  financialYear: string;
  uhidId?: number;
  newPatient?: UhidRequest;
  registrationCategory: RegistrationCategory;
  voucherType?: string;
  registrationDateTime?: string;
  consultantId?: number;
  consultantName?: string;
  departmentCode?: string;
  priceListNature: string;
  serviceCode?: string;
  serviceDescription?: string;
  consultationFee?: number;
  patientClass?: PatientClassType;
  referredBy: string;
  referredType?: ReferredType;
  organizationId: number;
  tpaHolderName?: string;
  tpaPolicyNumber?: string;
  tpaRelationship?: string;
  priority?: Priority;
  presentingComplaints?: string;
  discountAmount?: number;
  discountPercent?: number;
  discountReason?: string;
  discountGivenBy?: string;
  paymentMode?: PaymentMode;
  oldRegistrationNumber?: string;
  appointmentTokenId?: number;
}

export interface OpdRegistrationResponse {
  id: number;
  registrationNumber: string;
  siteId: string;
  financialYear: string;
  uhidId: number;
  uhidNumber: string;
  patientName: string;
  registrationCategory: RegistrationCategory;
  voucherType?: string;
  registrationDateTime: string;
  consultantId?: number;
  consultantName?: string;
  departmentCode?: string;
  priceListNature: string;
  serviceCode?: string;
  serviceDescription?: string;
  consultationFee?: number;
  patientClass?: PatientClassType;
  referredBy: string;
  referredType?: ReferredType;
  organizationId: number;
  organizationName: string;
  tpaHolderName?: string;
  tpaPolicyNumber?: string;
  tpaRelationship?: string;
  priority: Priority;
  presentingComplaints?: string;
  discountAmount?: number;
  discountPercent?: number;
  discountReason?: string;
  discountGivenBy?: string;
  paymentMode?: PaymentMode;
  grossAmount: number;
  discountTotal: number;
  roundOff: number;
  netAmount: number;
  oldRegistrationNumber?: string;
  validUpto?: string;
  billApproved: boolean;
  isCancelled: boolean;
  specialRemarks?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReferredByUpdateRequest {
  newReferredBy: string;
}

export interface ConsultantReassignRequest {
  newConsultantId: number;
  newConsultantName?: string;
}

export interface AuditLogResponse {
  id: number;
  changeType: AuditChangeType;
  oldValueJson?: string;
  newValueJson?: string;
  changedBy?: number;
  changedAt: string;
  reason?: string;
}

export interface PatientFileResponse {
  identity: UhidResponse;
  opdVisits: OpdRegistrationResponse[];
  otherTabsAvailable: boolean;
}

export interface OrganizationRequest {
  name: string;
  code: string;
  isTpa?: boolean;
}

export interface OrganizationResponse {
  id: number;
  name: string;
  code: string;
  isTpa: boolean;
  isActive: boolean;
}

export interface PagedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
