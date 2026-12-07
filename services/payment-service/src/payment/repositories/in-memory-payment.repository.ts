import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PaymentTransaction } from '@homestay/shared-types';
import { IPaymentRepository } from './payment.repository.interface';

@Injectable()
export class InMemoryPaymentRepository
  implements IPaymentRepository, OnModuleInit
{
  private readonly logger = new Logger(InMemoryPaymentRepository.name);
  private readonly payments = new Map<string, PaymentTransaction>();

  onModuleInit(): void {
    this.seedDemoPayment();
  }

  getDriverName(): string {
    return 'in-memory (no-db, sandbox-ready)';
  }

  async findById(id: string): Promise<PaymentTransaction | null> {
    return this.payments.get(id) ?? null;
  }

  async findByBookingId(bookingId: string): Promise<PaymentTransaction | null> {
    const matches = Array.from(this.payments.values())
      .filter((p) => p.bookingId === bookingId)
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    return matches[0] ?? null;
  }

  async findByGuestId(guestId: string): Promise<PaymentTransaction[]> {
    return Array.from(this.payments.values())
      .filter((p) => p.guestId === guestId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  async findByHostId(hostId: string): Promise<PaymentTransaction[]> {
    return Array.from(this.payments.values())
      .filter((p) => p.hostId === hostId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  async save(payment: PaymentTransaction): Promise<PaymentTransaction> {
    this.payments.set(payment.id, payment);
    return payment;
  }

  async count(): Promise<number> {
    return this.payments.size;
  }

  private seedDemoPayment(): void {
    const now = new Date().toISOString();
    const transferContent = 'ANSTAY AS-DEMO-001';
    const sample: PaymentTransaction = {
      id: 'pay_demo_001',
      transactionCode: 'PAY-DEMO-001',
      bookingId: 'bkg_demo_001',
      bookingCode: 'AS-DEMO-001',
      homestayId: 'hst_dalat_01',
      homestayTitle: 'Nhà Gỗ Thông Reo',
      guestId: 'usr_demo_guest_01',
      guestName: 'Nguyễn Minh Anh',
      hostId: 'usr_demo_host_01',
      amount: 2172000,
      currency: 'VND',
      method: 'VIETQR',
      status: 'PAID',
      paidAt: now,
      vietQr: {
        bankCode: 'MB',
        bankName: 'Ngân hàng TMCP Quân Đội (MB Bank)',
        accountNumber: '090123456789',
        accountName: 'CONG TY TNHH ANSTAY',
        amount: 2172000,
        transferContent,
        qrImageUrl: `https://img.vietqr.io/image/MB-090123456789-compact2.png?amount=2172000&addInfo=${encodeURIComponent(transferContent)}&accountName=${encodeURIComponent('CONG TY TNHH ANSTAY')}`,
      },
      createdAt: now,
      updatedAt: now,
    };

    this.payments.set(sample.id, sample);
    this.logger.log(
      `In-Memory Payment Repository initialized with 1 demo receipt (${sample.transactionCode})`
    );
  }
}
