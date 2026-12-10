import {
  Booking,
  BookingStatus,
  PaymentMethod,
  PaymentStatus,
} from '@homestay/shared-types';

export const BOOKING_REPOSITORY = Symbol('BOOKING_REPOSITORY');

export interface IBookingRepository {
  getDriverName(): string;
  findById(id: string): Promise<Booking | null>;
  findByGuestId(guestId: string): Promise<Booking[]>;
  findByHostId(hostId: string): Promise<Booking[]>;
  findActiveByHomestayId(homestayId: string): Promise<Booking[]>;
  findAllActive(): Promise<Booking[]>;
  findOverlappingHomestayIds(checkIn: string, checkOut: string): Promise<string[]>;
  create(booking: Booking): Promise<Booking>;
  updateStatus(id: string, status: BookingStatus): Promise<Booking | null>;
  updatePayment(
    id: string,
    payload: {
      paymentStatus: PaymentStatus;
      paymentMethod?: PaymentMethod;
      paymentId?: string;
      paidAt?: string;
      status?: BookingStatus;
    }
  ): Promise<Booking | null>;
  count(): Promise<number>;
}
