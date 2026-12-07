import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  Booking,
  isPaymentMethod,
  isPaymentStatus,
  PaymentTransaction,
} from '@homestay/shared-types';
import { createBookingSchema } from '@homestay/shared-validation';
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_META } from '@/lib/format';
import { VietQrCard } from '../vietqr-card';
import { CheckoutClient } from '../checkout-client';

const mockPush = vi.fn();
const mockReplace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    refresh: vi.fn(),
  }),
}));

const MOCK_AUTH = {
  user: {
    id: 'usr_demo_guest_01',
    username: 'khachhang',
    fullName: 'Nguyễn Minh Anh',
    role: 'GUEST',
  },
  loading: false,
};

vi.mock('@/components/providers/auth-provider', () => ({
  useAuth: () => MOCK_AUTH,
}));

const MOCK_BOOKING: Booking = {
  id: 'bkg_test_001',
  bookingCode: 'AS-2026-PAY001',
  homestayId: 'hst_dalat_01',
  homestayTitle: 'Nhà Gỗ Thông Reo',
  homestayCity: 'Đà Lạt',
  homestayGradient: 'from-emerald-800 via-teal-700 to-emerald-600',
  hostId: 'usr_demo_host_01',
  guestId: 'usr_demo_guest_01',
  guestName: 'Nguyễn Minh Anh',
  guestPhone: '0901234567',
  checkIn: '2026-12-20',
  checkOut: '2026-12-22',
  checkInTime: '14:30',
  guests: 2,
  status: 'PENDING',
  paymentStatus: 'UNPAID',
  pricing: {
    nights: 2,
    pricePerNight: 950000,
    subtotal: 1900000,
    cleaningFee: 120000,
    serviceFee: 152000,
    totalPrice: 2172000,
    currency: 'VND',
  },
  createdAt: '2026-12-07T10:00:00.000Z',
  updatedAt: '2026-12-07T10:00:00.000Z',
};

const MOCK_PENDING_VIETQR: PaymentTransaction = {
  id: 'pay_test_001',
  transactionCode: 'PAY-2026-ABC123',
  bookingId: MOCK_BOOKING.id,
  bookingCode: MOCK_BOOKING.bookingCode,
  homestayId: MOCK_BOOKING.homestayId,
  homestayTitle: MOCK_BOOKING.homestayTitle,
  guestId: MOCK_BOOKING.guestId,
  guestName: MOCK_BOOKING.guestName,
  hostId: MOCK_BOOKING.hostId,
  amount: 2172000,
  currency: 'VND',
  method: 'VIETQR',
  status: 'PENDING',
  expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
  vietQr: {
    bankCode: 'MB',
    bankName: 'Ngân hàng TMCP Quân Đội (MB Bank)',
    accountNumber: '090123456789',
    accountName: 'CONG TY TNHH ANSTAY',
    amount: 2172000,
    transferContent: 'ANSTAY AS-2026-PAY001',
    qrImageUrl: 'https://img.vietqr.io/image/MB-090123456789-compact2.png',
  },
  createdAt: '2026-12-07T10:00:00.000Z',
  updatedAt: '2026-12-07T10:00:00.000Z',
};

describe('Payment types, formatters, and Checkout UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates PaymentMethod and PaymentStatus runtime type guards', () => {
    expect(isPaymentMethod('VIETQR')).toBe(true);
    expect(isPaymentMethod('MOMO')).toBe(true);
    expect(isPaymentMethod('CASH_ON_ARRIVAL')).toBe(true);
    expect(isPaymentMethod('BITCOIN')).toBe(false);

    expect(isPaymentStatus('PAID')).toBe(true);
    expect(isPaymentStatus('PAY_AT_PROPERTY')).toBe(true);
    expect(isPaymentStatus('REFUNDED')).toBe(true);
    expect(isPaymentStatus('UNKNOWN')).toBe(false);

    expect(PAYMENT_METHOD_LABELS.VIETQR).toContain('VietQR');
    expect(PAYMENT_STATUS_META.REFUNDED.label).toBe('Đã hoàn tiền');
  });

  it('enforces required guestPhone and 30-minute checkInTime in createBookingSchema', () => {
    const basePayload = {
      homestayId: 'hst_dalat_01',
      checkIn: '2026-12-20',
      checkOut: '2026-12-22',
      checkInTime: '14:30',
      guests: 2,
      guestPhone: '0901234567',
    };

    expect(createBookingSchema.safeParse(basePayload).success).toBe(true);
    expect(
      createBookingSchema.safeParse({ ...basePayload, guestPhone: '' }).success
    ).toBe(false);
    expect(
      createBookingSchema.safeParse({ ...basePayload, checkInTime: '' }).success
    ).toBe(false);
    expect(
      createBookingSchema.safeParse({ ...basePayload, checkInTime: '14:15' })
        .success
    ).toBe(false);
  });

  it('renders VietQrCard bank details and transfer content', () => {
    render(<VietQrCard instruction={MOCK_PENDING_VIETQR.vietQr!} />);
    expect(screen.getByText('090123456789')).toBeInTheDocument();
    expect(screen.getByText('ANSTAY AS-2026-PAY001')).toBeInTheDocument();
    expect(screen.getByText('2,172,000đ')).toBeInTheDocument();
  });

  it('completes VietQR Sandbox checkout and opens printable receipt', async () => {
    const paidTx: PaymentTransaction = {
      ...MOCK_PENDING_VIETQR,
      status: 'PAID',
      paidAt: '2026-12-07T10:05:00.000Z',
    };

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/bookings/bkg_test_001')) {
        return new Response(
          JSON.stringify({ success: true, data: { booking: MOCK_BOOKING } }),
          { status: 200 }
        );
      }
      if (url.includes('/api/payments/booking/bkg_test_001')) {
        return new Response(
          JSON.stringify({ success: true, data: { payment: null } }),
          { status: 200 }
        );
      }
      if (url.includes('/api/payments/intent')) {
        return new Response(
          JSON.stringify({ success: true, data: { payment: MOCK_PENDING_VIETQR } }),
          { status: 200 }
        );
      }
      if (url.includes('/sandbox-confirm')) {
        return new Response(
          JSON.stringify({ success: true, data: { payment: paidTx } }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ success: false }), { status: 404 });
    });

    render(<CheckoutClient bookingId="bkg_test_001" />);

    await waitFor(() => {
      expect(screen.getByText('ANSTAY AS-2026-PAY001')).toBeInTheDocument();
    });

    expect(screen.getByText(/Thời gian giữ chỗ còn lại/)).toBeInTheDocument();
    expect(screen.getByText(/20\/12\/2026/)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Xác nhận đã chuyển khoản/i })
    );

    await waitFor(() => {
      expect(screen.getByText('Thanh toán thành công!')).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole('button', { name: /Xem & In biên lai/i })
    );

    expect(screen.getByRole('dialog', { name: 'Biên lai thanh toán' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalled();
  });

  it('allows selecting Cash on Arrival and records PAY_AT_PROPERTY', async () => {
    const cashTx: PaymentTransaction = {
      ...MOCK_PENDING_VIETQR,
      method: 'CASH_ON_ARRIVAL',
      status: 'PAY_AT_PROPERTY',
      vietQr: undefined,
      expiresAt: undefined,
    };

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/api/bookings/bkg_test_001')) {
        return new Response(
          JSON.stringify({ success: true, data: { booking: MOCK_BOOKING } }),
          { status: 200 }
        );
      }
      if (url.includes('/api/payments/booking/bkg_test_001')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: { payment: MOCK_PENDING_VIETQR },
          }),
          { status: 200 }
        );
      }
      if (url.includes('/api/payments/intent')) {
        const parsed = JSON.parse(String(init?.body || '{}'));
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              payment:
                parsed.method === 'CASH_ON_ARRIVAL'
                  ? cashTx
                  : MOCK_PENDING_VIETQR,
            },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ success: false }), { status: 404 });
    });

    render(<CheckoutClient bookingId="bkg_test_001" />);

    await waitFor(() => {
      expect(screen.getByText('Khi nhận phòng')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Khi nhận phòng'));

    fireEvent.click(
      screen.getByRole('button', {
        name: /Xác nhận thanh toán khi nhận phòng/i,
      })
    );

    await waitFor(() => {
      expect(
        screen.getByText('Đã xác nhận thanh toán khi nhận phòng')
      ).toBeInTheDocument();
    });
  });
});
