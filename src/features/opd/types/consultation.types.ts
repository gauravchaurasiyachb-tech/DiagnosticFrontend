export type ConsultationApprovalStatus = 'PENDING' | 'APPROVED';
export type DurationUnit = 'DAY' | 'DAY_NEXT' | 'WEEK' | 'WEEK_NEXT' | 'MONTH' | 'MONTH_NEXT' | 'DOSE';
export type OrderType = 'INVESTIGATION' | 'SERVICE';
export type OrderStatus = 'ORDERED' | 'CANCELLED';

export interface ConsultationRequest {
  siteId: string;
  financialYear?: string;
  opdRegistrationId: number;
  uhidId: number;
  uhidNumber?: string;
  patientName?: string;
  consultantId: number;
  consultantName: string;
  consultationDateTime?: string;
  diagnosis?: string;
  chiefComplaints?: string;
  historyNotes?: string;
  examinationFindings?: string;
  allergies?: string[];
  referredToConsultantId?: number;
  referredToConsultantName?: string;
  referralRemark?: string;
  nextFollowUpDate?: string;
}

export interface ConsultationResponse {
  id: number;
  siteId: string;
  financialYear?: string;
  opdRegistrationId: number;
  uhidId: number;
  uhidNumber?: string;
  patientName?: string;
  consultantId: number;
  consultantName: string;
  consultationDateTime: string;
  diagnosis?: string;
  chiefComplaints?: string;
  historyNotes?: string;
  examinationFindings?: string;
  allergies: string[];
  referredToConsultantId?: number;
  referredToConsultantName?: string;
  referralRemark?: string;
  nextFollowUpDate?: string;
  approvalStatus: ConsultationApprovalStatus;
  approvedBy?: number;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VitalsEntryRequest {
  temperature?: number;
  bpSystolic?: number;
  bpDiastolic?: number;
  weight?: number;
  height?: number;
  pulse?: number;
  spo2?: number;
  respirationRate?: number;
  findings?: string;
}

export interface VitalsEntryResponse {
  id: number;
  recordedAt: string;
  temperature?: number;
  bpSystolic?: number;
  bpDiastolic?: number;
  weight?: number;
  height?: number;
  bmi?: number;
  pulse?: number;
  spo2?: number;
  respirationRate?: number;
  findings?: string;
  recordedBy?: number;
}

export interface MedicineAdviceRequest {
  medicineName: string;
  doseText: string;
  frequency: string;
  durationCount: number;
  durationUnit: DurationUnit;
  instructions?: string;
  remark?: string;
}

export interface MedicineAdviceResponse {
  id: number;
  medicineName: string;
  doseText: string;
  frequency: string;
  durationCount: number;
  durationUnit: DurationUnit;
  instructions?: string;
  remark?: string;
}

export interface ClinicalOrderRequest {
  orderType: OrderType;
  description: string;
  remark?: string;
}

export interface ClinicalOrderResponse {
  id: number;
  orderType: OrderType;
  description: string;
  remark?: string;
  status: OrderStatus;
}

export interface ApprovalRequest {
  approved: boolean;
}
