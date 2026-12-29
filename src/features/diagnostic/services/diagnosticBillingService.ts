import apiClient from '../../../shared/services/apiClient';

export type BillingEntryType = 'DISCOUNT' | 'RECEIPT' | 'REFUND' | 'CANCEL';
export type PaymentMode = 'CASH' | 'CARD' | 'INSURANCE';

export interface DiagnosticBillingEntry {
  id: number;
  entryType: BillingEntryType;
  amount: number;
  paymentMode?: PaymentMode;
  referenceNumber?: string;
  reason?: string;
  createdAt: string;
}

export interface DiagnosticBill {
  orderId: number;
  orderNumber: string;
  patientUhid: string;
  patientName?: string;
  status: string;
  totalAmount: number;
  discountAmount: number;
  receiptAmount: number;
  refundAmount: number;
  balance: number;
  entries: DiagnosticBillingEntry[];
}

export const diagnosticBillingService = {
  getBill: async (orderNumber: string): Promise<DiagnosticBill> => {
    const response = await apiClient.get(`/diagnostic/billing/${encodeURIComponent(orderNumber)}`);
    return response.data.data;
  },
  discount: async (orderNumber: string, amount: number, reason: string): Promise<DiagnosticBill> => {
    const response = await apiClient.post(`/diagnostic/billing/${encodeURIComponent(orderNumber)}/discount`, { amount, reason });
    return response.data.data;
  },
  receipt: async (orderNumber: string, amount: number, paymentMode: PaymentMode, reason?: string): Promise<DiagnosticBill> => {
    const response = await apiClient.post(`/diagnostic/billing/${encodeURIComponent(orderNumber)}/receipts`, { amount, paymentMode, reason });
    return response.data.data;
  },
  refund: async (orderNumber: string, amount: number, paymentMode: PaymentMode, reason: string): Promise<DiagnosticBill> => {
    const response = await apiClient.post(`/diagnostic/billing/${encodeURIComponent(orderNumber)}/refunds`, { amount, paymentMode, reason });
    return response.data.data;
  },
  cancel: async (orderNumber: string, reason: string): Promise<DiagnosticBill> => {
    const response = await apiClient.post(`/diagnostic/billing/${encodeURIComponent(orderNumber)}/cancel`, { reason });
    return response.data.data;
  },
};
