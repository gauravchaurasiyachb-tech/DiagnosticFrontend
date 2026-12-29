export type PaymentMode = 'CASH' | 'CARD' | 'CHEQUE' | 'BANK_TRANSFER' | 'UPI' | 'OTHER';
export type ReceiptType = 'RECEIPT' | 'REFUND';
export type ProposedTreatment = 'CONSERVATIVE' | 'OPERATIVE' | 'CONSERVATIVE_AND_OPERATIVE';
export type AdvanceTransactionType = 'DEPOSIT' | 'REFUND';

export interface ServiceChargeRequest {
  siteId: string;
  opdRegistrationId: number;
  uhidId: number;
  description: string;
  consultantName?: string;
  quantity: number;
  rate: number;
}

export interface DiscountResponse {
  id: number;
  discountPercent?: number;
  discountAmount: number;
  discountReason: string;
  discountGivenBy: string;
  createdAt: string;
}

export interface ServiceChargeResponse {
  id: number;
  opdRegistrationId: number;
  uhidId: number;
  description: string;
  consultantName?: string;
  quantity: number;
  rate: number;
  grossAmount: number;
  discountTotal: number;
  netAmount: number;
  isCancelled: boolean;
  cancelReason?: string;
  createdAt: string;
  discounts: DiscountResponse[];
}

export interface DiscountRequest {
  discountPercent?: number;
  discountAmount?: number;
  discountReason: string;
  discountGivenBy: string;
}

export interface ReceiptRequest {
  siteId: string;
  opdRegistrationId: number;
  uhidId: number;
  amount: number;
  paymentMode: PaymentMode;
  remark?: string;
}

export interface ReceiptResponse {
  id: number;
  receiptNumber: string;
  opdRegistrationId: number;
  uhidId: number;
  receiptType: ReceiptType;
  amount: number;
  paymentMode: PaymentMode;
  remark?: string;
  isCancelled: boolean;
  createdAt: string;
}

export interface RegistrationBalanceResponse {
  opdRegistrationId: number;
  grossTotal: number;
  netChargeTotal: number;
  receiptTotal: number;
  refundTotal: number;
  balance: number;
}

export interface EstimateLineDto {
  description: string;
  quantity: number;
  rate: number;
}

export interface EstimateRequest {
  siteId: string;
  uhidId: number;
  organizationName?: string;
  consultantName?: string;
  proposedTreatment?: ProposedTreatment;
  diagnosis?: string;
  remarks?: string;
  lines: EstimateLineDto[];
}

export interface EstimateLine {
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface EstimateResponse {
  id: number;
  estimateNumber: string;
  uhidId: number;
  organizationName?: string;
  consultantName?: string;
  proposedTreatment?: ProposedTreatment;
  diagnosis?: string;
  remarks?: string;
  lines: EstimateLine[];
  grossAmount: number;
  isCancelled: boolean;
  createdAt: string;
}

export interface PatientAdvanceRequest {
  siteId: string;
  uhidId: number;
  cardNumber: string;
}

export interface AdvanceTransactionRequest {
  amount: number;
  paymentMode: PaymentMode;
  remark?: string;
}

export interface AdvanceTransactionResponse {
  id: number;
  voucherNumber: string;
  transactionType: AdvanceTransactionType;
  amount: number;
  paymentMode: PaymentMode;
  remark?: string;
  isCancelled: boolean;
  createdAt: string;
}

export interface PatientAdvanceResponse {
  id: number;
  cardNumber: string;
  uhidId: number;
  balance: number;
  isActive: boolean;
  transactions: AdvanceTransactionResponse[];
}
