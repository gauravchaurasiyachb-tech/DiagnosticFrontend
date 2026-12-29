export type Weekday =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY'
  | 'ALL_DAYS';

export type SlotStatus = 'WAITING' | 'BLOCK' | 'CANCEL' | 'POSTPONE';
export type TokenBlockNature = 'NONE' | 'EVEN_TOKEN' | 'ODD_TOKEN';

export interface ConsultantOption {
  consultantId: number;
  consultantName: string;
}

export interface ConsultantShiftRequest {
  siteId: string;
  consultantId: number;
  consultantName: string;
  weekday: Weekday;
  fromTime: string;
  toTime: string;
  slotMinutes?: number;
}

export interface ConsultantShiftResponse {
  id: number;
  siteId: string;
  consultantId: number;
  consultantName: string;
  weekday: Weekday;
  fromTime: string;
  toTime: string;
  slotMinutes: number;
  isActive: boolean;
}

export interface ConsultantLeaveRequest {
  siteId: string;
  consultantId: number;
  fromDate: string;
  toDate: string;
  fromTime?: string;
  toTime?: string;
  reason?: string;
}

export interface ScheduleDateResponse {
  date: string;
  onLeave: boolean;
  leaveFromTime?: string;
  leaveToTime?: string;
}

export interface AppointmentSlotResponse {
  id: number;
  consultantId: number;
  consultantName: string;
  appointmentDate: string;
  tokenNo: number;
  fromTime: string;
  toTime: string;
  status: SlotStatus;
  uhidId?: number;
  uhidNumber?: string;
  patientName?: string;
  onLeave: boolean;
}

export interface GenerateListRequest {
  siteId: string;
  financialYear?: string;
  consultantId: number;
  consultantName: string;
  date: string;
  tokenBlockNature?: TokenBlockNature;
}

export interface BookSlotRequest {
  uhidId: number;
  uhidNumber: string;
  patientName: string;
}

export interface CancelSlotRequest {
  reason?: string;
  postpone?: boolean;
}

export interface DeleteTokensRequest {
  siteId: string;
  beforeDate: string;
  consultantId?: number;
}
