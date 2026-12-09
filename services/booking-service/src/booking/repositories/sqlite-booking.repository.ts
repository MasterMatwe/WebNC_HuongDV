import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  Booking,
  BookingStatus,
  PaymentMethod,
  PaymentStatus,
} from '@homestay/shared-types';
import { SqliteMap } from '@homestay/shared-database';
import { IBookingRepository } from './booking.repository.interface';

@Injectable()
export class SqliteBookingRepository
  implements IBookingRepository, OnModuleInit
{
  private readonly logger = new Logger(SqliteBookingRepository.name);
  private readonly bookings = new SqliteMap<Booking>(
    'bookings',
    [
      'bookingCode',
      'homestayId',
      'guestId',
      'hostId',
      'checkIn',
      'checkOut',
      'status',
      'paymentStatus',
      'createdAt',
    ]
  );

  onModuleInit(): void {
    this.seedDemoBooking();
  }

  getDriverName(): string {
    return 'SQLite';
  }

  async findById(id: string): Promise<Booking | null> {
    return this.bookings.get(id) ?? null;
  }

  async findByGuestId(guestId: string): Promise<Booking[]> {
    return Array.from(this.bookings.values())
      .filter((b) => b.guestId === guestId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  async findByHostId(hostId: string): Promise<Booking[]> {
    return Array.from(this.bookings.values())
      .filter((b) => b.hostId === hostId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  async findActiveByHomestayId(homestayId: string): Promise<Booking[]> {
    return Array.from(this.bookings.values()).filter(
      (b) =>
        b.homestayId === homestayId &&
        (b.status === 'PENDING' || b.status === 'CONFIRMED')
    );
  }

  async findAllActive(): Promise<Booking[]> {
    return Array.from(this.bookings.values()).filter(
      (b) => b.status === 'PENDING' || b.status === 'CONFIRMED'
    );
  }

  async create(booking: Booking): Promise<Booking> {
    this.bookings.set(booking.id, booking);
    return booking;
  }

  async updateStatus(
    id: string,
    status: BookingStatus
  ): Promise<Booking | null> {
    const existing = this.bookings.get(id);
    if (!existing) return null;
    const updated: Booking = {
      ...existing,
      status,
      updatedAt: new Date().toISOString(),
    };
    this.bookings.set(id, updated);
    return updated;
  }

  async updatePayment(
    id: string,
    payload: {
      paymentStatus: PaymentStatus;
      paymentMethod?: PaymentMethod;
      paymentId?: string;
      paidAt?: string;
      status?: BookingStatus;
    }
  ): Promise<Booking | null> {
    const existing = this.bookings.get(id);
    if (!existing) return null;
    const updated: Booking = {
      ...existing,
      paymentStatus: payload.paymentStatus,
      paymentMethod: payload.paymentMethod ?? existing.paymentMethod,
      paymentId: payload.paymentId ?? existing.paymentId,
      paidAt: payload.paidAt ?? existing.paidAt,
      status: payload.status ?? existing.status,
      updatedAt: new Date().toISOString(),
    };
    this.bookings.set(id, updated);
    return updated;
  }

  async count(): Promise<number> {
    return this.bookings.size;
  }

  private seedDemoBooking(): void {
    if (this.bookings.size > 0) return;

    const today = new Date();
    const checkInDate = new Date(today.getTime() + 10 * 86400000);
    const checkOutDate = new Date(today.getTime() + 12 * 86400000);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    const now = today.toISOString();

    const sample: Booking = {
      id: 'bkg_demo_001',
      bookingCode: 'AS-DEMO-001',
      homestayId: 'hst_dalat_01',
      homestayTitle: 'Nhà Gỗ Thông Reo',
      homestayCity: 'Đà Lạt',
      homestayGradient: 'from-emerald-800 via-teal-700 to-emerald-600',
      hostId: 'usr_demo_host_01',
      guestId: 'usr_demo_guest_01',
      guestName: 'Nguyễn Minh Anh',
      guestPhone: '0901234567',
      checkIn: fmt(checkInDate),
      checkOut: fmt(checkOutDate),
      checkInTime: '15:00',
      guests: 2,
      note: 'Nhờ chủ nhà chuẩn bị thêm 1 bộ khăn tắm và bếp nướng BBQ buổi tối.',
      status: 'CONFIRMED',
      paymentStatus: 'PAID',
      paymentMethod: 'VIETQR',
      paymentId: 'pay_demo_001',
      paidAt: now,
      pricing: {
        nights: 2,
        pricePerNight: 950000,
        subtotal: 1900000,
        cleaningFee: 120000,
        serviceFee: 152000,
        totalPrice: 2172000,
        currency: 'VND',
      },
      createdAt: now,
      updatedAt: now,
    };

    this.bookings.set(sample.id, sample);
    this.logger.log(
      `SQLite Booking Repository initialized with 1 sample booking (${sample.checkIn} -> ${sample.checkOut})`
    );
  }
}
