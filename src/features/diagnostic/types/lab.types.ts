// Enums — mirror backend com.arogya.laboratory.entity.* exactly
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type PatientType = 'OPD' | 'IPD' | 'DAY_CARE' | 'EMERGENCY';
export type Priority = 'NORMAL' | 'STAT' | 'URGENT';
export type LabOrderStatus = 'REGISTERED' | 'COLLECTED' | 'PROCESSING' | 'VALIDATED' | 'APPROVED' | 'RELEASED' | 'CANCELLED';
export type PaymentMode = 'CASH' | 'CARD' | 'INSURANCE' | 'CREDIT_REGISTRATION' | 'CREDIT_ORGANIZATION';
export type TestCategory = 'HEMATOLOGY' | 'BIOCHEMISTRY' | 'IMMUNOLOGY' | 'MICROBIOLOGY' | 'RADIOLOGY' | 'PATHOLOGY';
export type SampleType = 'BLOOD' | 'URINE' | 'SERUM' | 'PLASMA' | 'CSF' | 'STOOL' | 'SPUTUM' | 'TISSUE';

// ---- Patient ----
export interface Patient {
  id: number;
  uhid: string;
  firstName: string;
  lastName?: string;
  gender: Gender;
  dob?: string;
  mobile: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  referredBy?: string;
  patientType: PatientType;
  financialYear?: string;
  approved?: boolean;
  expired?: boolean;
  discarded?: boolean;
  tpaPatient?: boolean;
  discharged?: boolean;
  visitNumber?: string;
}

export interface PatientRegistrationRequest {
  siteId: string;
  firstName: string;
  lastName?: string;
  gender: Gender;
  dob?: string;
  mobile: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  referredBy?: string;
  patientType: PatientType;
  financialYear?: string;
  approved?: boolean;
  expired?: boolean;
  discarded?: boolean;
  tpaPatient?: boolean;
  discharged?: boolean;
  visitNumber?: string;
}

// ---- Test Master ----
export interface DiagnosticTest {
  id: number;
  code: string;
  name: string;
  shortName?: string;
  category: TestCategory;
  testGroup?: string;
  sampleType: SampleType;
  price: number;
  isActive: boolean;
}

export interface DiagnosticTestRequest {
  // code: string;
  name: string;
  shortName?: string;
  category: TestCategory;
  testGroup?: string;
  sampleType: SampleType;
  price: number;
  isActive?: boolean;
}

// ---- Test Results ----
export interface TestResult {
  id: number;
  parameterName: string;
  value: string;
  unit?: string;
  referenceRange?: string;
  isAbnormal: boolean;
  isCritical: boolean;
  remarks?: string;
}

export interface TestResultRequest {
  parameterName: string;
  value: string;
  unit?: string;
  referenceRange?: string;
  isCritical?: boolean;
  remarks?: string;
}

export interface SaveResultsRequest {
  interpretation?: string;
  technician?: string;
  results: TestResultRequest[];
}

// ---- Lab Order / Lab Order Test ----
export interface LabTest {
  id: number;
  testCode: string;
  testName: string;
  category: TestCategory;
  sampleType: SampleType;
  price: number;
  isStat: boolean;
  status: LabOrderStatus;
  interpretation?: string;
  technician?: string;
  notes?: string;
  results?: TestResult[];
}

export interface LabOrder {
  id: number;
  orderNumber: string;
  patientUhid: string;
  patientName?: string;
  doctorId?: number;
  doctorName?: string;
  priority: Priority;
  status: LabOrderStatus;
  paymentMode: PaymentMode;
  totalAmount: number;
  discount: number;
  netAmount: number;
  remarks?: string;
  siteId: string;
  financialYear?: string;
  sampleType?: SampleType;
  containerType?: string;
  sampleVolume?: string;
  collectionNotes?: string;
  collectedAt?: string;
  approvedAt?: string;
  approvalComments?: string;
  sampleLocation?: string;
  createdAt: string;
  tests: LabTest[];
}

export interface LabOrderRequest {
  siteId: string;
  financialYear?: string;
  patientUhid: string;
  doctorId?: number;
  doctorName?: string;
  priority: Priority;
  paymentMode: PaymentMode;
  tests: string[]; // test codes
  packages?: string[];
  visitNumber?: string;
  payerOrganization?: string;
  remarks?: string;
}

export interface SampleCollectionRequest {
  sampleType: SampleType;
  containerType?: string;
  sampleVolume?: string;
  collectionNotes?: string;
}

export interface ApprovalRequest {
  approved: boolean;
  comments?: string;
}


export enum MasterType {
  UNIT = 'UNIT',
  SAMPLE_TYPE = 'SAMPLE-TYPE',
  TEST_CATEGORY = 'TEST-CATEGORY',
  TEST_GROUP = 'TEST-GROUP',
  DEPARTMENT = 'DEPARTMENT',
  TEST_METHOD = 'TEST-METHOD',
  CONTAINER = 'CONTAINER',
  PRIORITY = 'PRIORITY',
  RESULT_REMARK = 'RESULT-REMARK',
  ORGANISM = 'ORGANISM',
  ANTIBIOTIC = 'ANTIBIOTIC',
  MACHINE = 'MACHINE',
  OUTSOURCE_CENTER = 'OUTSOURCE-CENTER',
  RADIOLOGY_TEMPLATE = 'RADIOLOGY-TEMPLATE',
  CONSUMPTION_ITEM = 'CONSUMPTION-ITEM',
}

export const MASTER_LABELS: Record<MasterType, string> = {
  [MasterType.UNIT]: 'Unit',
  [MasterType.SAMPLE_TYPE]: 'Sample Type',
  [MasterType.TEST_CATEGORY]: 'Test Category',
  [MasterType.TEST_GROUP]: 'Test Group',
  [MasterType.DEPARTMENT]: 'Department',
  [MasterType.TEST_METHOD]: 'Test Method',
  [MasterType.CONTAINER]: 'Container',
  [MasterType.PRIORITY]: 'Priority',
  [MasterType.RESULT_REMARK]: 'Result Remark',
  [MasterType.ORGANISM]: 'Organism',
  [MasterType.ANTIBIOTIC]: 'Antibiotic',
  [MasterType.MACHINE]: 'Analyzer',
  [MasterType.OUTSOURCE_CENTER]: 'Outsource Center',
  [MasterType.RADIOLOGY_TEMPLATE]: 'Radiology Template',
  [MasterType.CONSUMPTION_ITEM]: 'Consumption Item',
};