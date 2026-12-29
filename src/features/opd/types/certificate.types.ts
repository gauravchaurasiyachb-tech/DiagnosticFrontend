export type CertificateType = 'MEDICAL' | 'DEATH';

export interface CertificateRequest {
  siteId: string;
  financialYear?: string;
  certificateType: CertificateType;
  opdRegistrationId: number;
  uhidId: number;
  uhidNumber?: string;
  patientName?: string;
  fromDate?: string;
  toDate?: string;
  medicalDiagnosis?: string;
  fitnessRemark?: string;
  dateOfDeath?: string;
  timeOfDeath?: string;
  causeOfDeath?: string;
  certifyingConsultantId?: number;
  certifyingConsultantName?: string;
}

export interface CertificateResponse {
  id: number;
  certificateNumber: string;
  certificateType: CertificateType;
  opdRegistrationId: number;
  uhidId: number;
  uhidNumber?: string;
  patientName?: string;
  fromDate?: string;
  toDate?: string;
  medicalDiagnosis?: string;
  fitnessRemark?: string;
  dateOfDeath?: string;
  timeOfDeath?: string;
  causeOfDeath?: string;
  certifyingConsultantId?: number;
  certifyingConsultantName?: string;
  isCancelled: boolean;
  cancelReason?: string;
  createdAt: string;
}
