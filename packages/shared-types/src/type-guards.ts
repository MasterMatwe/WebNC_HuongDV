import { ApiErrorResponse, ApiSuccessResponse } from './api.types';
import { UserRole } from './auth.types';
import { BookingStatus } from './booking.types';
import { Homestay } from './homestay.types';
import { PaymentMethod, PaymentStatus } from './payment.types';

const VALID_ROLES: readonly UserRole[] = ['GUEST', 'HOST', 'ADMIN'];
const VALID_BOOKING_STATUSES: readonly BookingStatus[] = [
  'PENDING',
  'CONFIRMED',
  'CANCELLED',
  'COMPLETED',
];
const VALID_PAYMENT_METHODS: readonly PaymentMethod[] = [
  'VIETQR',
  'MOMO',
  'VNPAY',
  'CASH_ON_ARRIVAL',
];
const VALID_PAYMENT_STATUSES: readonly PaymentStatus[] = [
  'UNPAID',
  'PENDING',
  'PAID',
  'PAY_AT_PROPERTY',
  'FAILED',
  'REFUNDED',
  'EXPIRED',
];

/**
 * Type Guard: checks whether an unknown JSON response conforms to ApiErrorResponse.
 */
export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  if (record.success !== false) return false;
  if (typeof record.error !== 'object' || record.error === null) return false;
  const err = record.error as Record<string, unknown>;
  return typeof err.code === 'string' && typeof err.message === 'string';
}

/**
 * Type Guard: checks whether an unknown JSON response conforms to ApiSuccessResponse<T>.
 */
export function isApiSuccessResponse<T = unknown>(
  value: unknown
): value is ApiSuccessResponse<T> {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return record.success === true && 'data' in record;
}

/**
 * Type Guard: validates UserRole at runtime.
 */
export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && VALID_ROLES.includes(value as UserRole);
}

/**
 * Type Guard: validates BookingStatus at runtime.
 */
export function isBookingStatus(value: unknown): value is BookingStatus {
  return (
    typeof value === 'string' &&
    VALID_BOOKING_STATUSES.includes(value as BookingStatus)
  );
}

/**
 * Type Guard: validates basic Homestay entity shape.
 */
export function isHomestay(value: unknown): value is Homestay {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.title === 'string' &&
    typeof record.city === 'string' &&
    typeof record.pricePerNight === 'number'
  );
}

/**
 * Type Guard: validates PaymentMethod at runtime.
 */
export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return (
    typeof value === 'string' &&
    VALID_PAYMENT_METHODS.includes(value as PaymentMethod)
  );
}

/**
 * Type Guard: validates PaymentStatus at runtime.
 */
export function isPaymentStatus(value: unknown): value is PaymentStatus {
  return (
    typeof value === 'string' &&
    VALID_PAYMENT_STATUSES.includes(value as PaymentStatus)
  );
}
