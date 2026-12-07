import { PaymentTransaction } from '@homestay/shared-types';

export const PAYMENT_REPOSITORY = Symbol('PAYMENT_REPOSITORY');

export interface IPaymentRepository {
  getDriverName(): string;
  findById(id: string): Promise<PaymentTransaction | null>;
  findByBookingId(bookingId: string): Promise<PaymentTransaction | null>;
  findByGuestId(guestId: string): Promise<PaymentTransaction[]>;
  findByHostId(hostId: string): Promise<PaymentTransaction[]>;
  save(payment: PaymentTransaction): Promise<PaymentTransaction>;
  count(): Promise<number>;
}
