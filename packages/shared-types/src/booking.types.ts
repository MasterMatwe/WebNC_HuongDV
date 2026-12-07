import { PaymentMethod, PaymentStatus } from './payment.types';

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

export interface PriceBreakdown {
  nights: number;
  pricePerNight: number;
  subtotal: number;
  cleaningFee: number;
  serviceFee: number;
  totalPrice: number;
  currency: 'VND';
}

export interface Booking {
  id: string;
  bookingCode: string;
  homestayId: string;
  homestayTitle: string;
  homestayCity: string;
  homestayGradient: string;
  hostId: string;
  guestId: string;
  guestName: string;
  guestPhone: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  checkInTime: string; // HH:00 or HH:30 (30-minute intervals)
  guests: number;
  note?: string;
  status: BookingStatus;
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  paymentId?: string;
  paidAt?: string;
  pricing: PriceBreakdown;
  createdAt: string;
  updatedAt: string;
}

export interface AvailabilityCheckResponse {
  homestayId: string;
  checkIn: string;
  checkOut: string;
  available: boolean;
  reason?: string;
  conflictingRanges?: Array<{ checkIn: string; checkOut: string }>;
  pricing?: PriceBreakdown;
}
