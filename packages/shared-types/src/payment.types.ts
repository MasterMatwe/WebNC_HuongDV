export type PaymentMethod = 'VIETQR' | 'MOMO' | 'VNPAY' | 'CASH_ON_ARRIVAL';

export type PaymentStatus =
  | 'UNPAID'
  | 'PENDING'
  | 'PAID'
  | 'PAY_AT_PROPERTY'
  | 'FAILED'
  | 'REFUNDED'
  | 'EXPIRED';

export interface VietQrInstruction {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  transferContent: string;
  qrImageUrl: string;
}

export interface WalletInstruction {
  provider: 'MOMO' | 'VNPAY';
  walletName: string;
  partnerOrderId: string;
  amount: number;
  description: string;
  sandboxNote: string;
}

export interface PaymentTransaction {
  id: string;
  transactionCode: string;
  bookingId: string;
  bookingCode: string;
  homestayId: string;
  homestayTitle: string;
  guestId: string;
  guestName: string;
  hostId: string;
  amount: number;
  currency: 'VND';
  method: PaymentMethod;
  status: PaymentStatus;
  expiresAt?: string;
  paidAt?: string;
  refundedAt?: string;
  refundCode?: string;
  refundReason?: string;
  failureReason?: string;
  vietQr?: VietQrInstruction;
  wallet?: WalletInstruction;
  createdAt: string;
  updatedAt: string;
}

export interface HostRevenueSummary {
  totalPaidRevenue: number;
  pendingCashRevenue: number;
  totalRefunded: number;
  paidCount: number;
  cashPendingCount: number;
  refundedCount: number;
}
