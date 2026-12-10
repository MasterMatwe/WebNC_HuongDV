'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CalendarDays,
  CheckCircle2,
  Clock,
  Landmark,
  Loader2,
  MapPin,
  Printer,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Booking,
  PaymentMethod,
  PaymentTransaction,
} from '@homestay/shared-types';
import { useAuth } from '@/components/providers/auth-provider';
import {
  formatDateDMY,
  formatDateTimeDMY,
  formatVnd,
  numberToVietnameseWords,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
} from '@/lib/format';
import { VietQrCard } from './vietqr-card';
import { PaymentReceiptModal } from './payment-receipt-modal';

interface CheckoutClientProps {
  bookingId: string;
}

type PaymentGroup = 'VIETQR' | 'WALLET' | 'CASH_ON_ARRIVAL';

function formatCountdown(secondsLeft: number): string {
  const safe = Math.max(0, secondsLeft);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CheckoutClient({ bookingId }: CheckoutClientProps) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [payment, setPayment] = useState<PaymentTransaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedGroup, setSelectedGroup] = useState<PaymentGroup>('VIETQR');
  const [walletProvider, setWalletProvider] = useState<'MOMO' | 'VNPAY'>('MOMO');
  const [submitting, setSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(15 * 60);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const loadedBookingRef = useRef<string | null>(null);

  const createOrSwitchIntent = useCallback(
    async (method: PaymentMethod) => {
      setSubmitting(true);
      setError(null);
      try {
        const res = await fetch('/api/payments/intent', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ bookingId, method }),
        });
        const json = await res.json();
        if (!res.ok) {
          setError(
            json?.error?.message || 'Không thể khởi tạo phiên thanh toán.'
          );
          return null;
        }
        const tx = json.data.payment as PaymentTransaction;
        setPayment(tx);
        if (tx.expiresAt) {
          const diff = Math.floor(
            (new Date(tx.expiresAt).getTime() - Date.now()) / 1000
          );
          setSecondsLeft(Math.max(0, diff));
        }
        return tx;
      } catch {
        setError('Không thể kết nối tới dịch vụ thanh toán.');
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [bookingId]
  );

  const userId = user?.id ?? null;

  const loadCheckoutData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const [bookingRes, paymentRes] = await Promise.all([
        fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
          cache: 'no-store',
        }),
        fetch(`/api/payments/booking/${encodeURIComponent(bookingId)}`, {
          cache: 'no-store',
        }),
      ]);

      const bookingJson = await bookingRes.json();
      if (!bookingRes.ok || !bookingJson?.data?.booking) {
        setError(
          bookingJson?.error?.message || 'Không tìm thấy đơn đặt phòng này.'
        );
        return;
      }

      const loadedBooking = bookingJson.data.booking as Booking;
      setBooking(loadedBooking);

      const paymentJson = paymentRes.ok ? await paymentRes.json() : null;
      const existingPayment =
        (paymentJson?.data?.payment as PaymentTransaction | null) || null;

      if (existingPayment) {
        setPayment(existingPayment);
        if (existingPayment.method === 'MOMO' || existingPayment.method === 'VNPAY') {
          setSelectedGroup('WALLET');
          setWalletProvider(existingPayment.method);
        } else if (existingPayment.method === 'CASH_ON_ARRIVAL') {
          setSelectedGroup('CASH_ON_ARRIVAL');
        } else {
          setSelectedGroup('VIETQR');
        }

        if (existingPayment.expiresAt) {
          const diff = Math.floor(
            (new Date(existingPayment.expiresAt).getTime() - Date.now()) / 1000
          );
          setSecondsLeft(Math.max(0, diff));
        }
      } else if (loadedBooking.status !== 'CANCELLED') {
        await createOrSwitchIntent('VIETQR');
      }
    } catch {
      setError('Không thể tải thông tin thanh toán.');
    } finally {
      setLoading(false);
    }
  }, [bookingId, userId, createOrSwitchIntent]);

  useEffect(() => {
    if (!authLoading && !userId) {
      router.replace(`/login?next=/checkout/${encodeURIComponent(bookingId)}`);
    }
  }, [authLoading, userId, router, bookingId]);

  useEffect(() => {
    if (!userId) return;
    const key = `${userId}:${bookingId}`;
    if (loadedBookingRef.current === key) return;
    loadedBookingRef.current = key;
    loadCheckoutData();
  }, [userId, bookingId, loadCheckoutData]);

  // Live 1-second countdown timer while awaiting online payment
  useEffect(() => {
    if (!payment || payment.status !== 'PENDING' || !payment.expiresAt) return;
    const timer = setInterval(() => {
      const diff = Math.floor(
        (new Date(payment.expiresAt!).getTime() - Date.now()) / 1000
      );
      setSecondsLeft(Math.max(0, diff));
    }, 1000);
    return () => clearInterval(timer);
  }, [payment]);

  const handleSelectGroup = async (group: PaymentGroup) => {
    setSelectedGroup(group);
    if (!booking || booking.status === 'CANCELLED') return;
    if (payment?.status === 'PAID' || payment?.status === 'REFUNDED') return;

    if (group === 'VIETQR') {
      await createOrSwitchIntent('VIETQR');
    } else if (group === 'WALLET') {
      await createOrSwitchIntent(walletProvider);
    }
    // For CASH_ON_ARRIVAL we wait for the user to explicitly click confirm
  };

  const handleSelectWalletProvider = async (provider: 'MOMO' | 'VNPAY') => {
    setWalletProvider(provider);
    if (selectedGroup === 'WALLET') {
      await createOrSwitchIntent(provider);
    }
  };

  const handleConfirmSandbox = async (
    outcome: 'SUCCESS' | 'FAILED' | 'CANCELLED'
  ) => {
    const desiredMethod: PaymentMethod =
      selectedGroup === 'WALLET' ? walletProvider : 'VIETQR';
    let activePayment = payment;
    if (!activePayment || activePayment.method !== desiredMethod) {
      activePayment = await createOrSwitchIntent(desiredMethod);
    }
    if (!activePayment) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/payments/${encodeURIComponent(activePayment.id)}/sandbox-confirm`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ outcome }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Xác nhận thanh toán thất bại.');
        return;
      }
      const updated = json.data.payment as PaymentTransaction;
      setPayment(updated);

      // Refresh booking so status badge & paymentStatus sync immediately
      const bRes = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
        cache: 'no-store',
      });
      if (bRes.ok) {
        const bJson = await bRes.json();
        if (bJson?.data?.booking) setBooking(bJson.data.booking);
      }
    } catch {
      setError('Không thể hoàn tất giao dịch thanh toán.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCashOnArrival = async () => {
    const tx = await createOrSwitchIntent('CASH_ON_ARRIVAL');
    if (tx) {
      const bRes = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
        cache: 'no-store',
      });
      if (bRes.ok) {
        const bJson = await bRes.json();
        if (bJson?.data?.booking) setBooking(bJson.data.booking);
      }
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-[#1f4d3a]" />
        <p className="text-sm text-stone-500">Đang chuẩn bị phiên thanh toán...</p>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
        <h1 className="mt-3 text-xl font-bold text-stone-900">
          {error || 'Không tìm thấy đơn đặt phòng'}
        </h1>
        <Link
          href="/bookings"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#1f4d3a] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Về danh sách đơn đặt phòng
        </Link>
      </div>
    );
  }

  const isPaid = payment?.status === 'PAID';
  const isPayAtProperty = payment?.status === 'PAY_AT_PROPERTY';
  const isRefunded = payment?.status === 'REFUNDED';
  const isCancelled = booking.status === 'CANCELLED';
  const isExpired =
    payment?.status === 'PENDING' && Boolean(payment.expiresAt) && secondsLeft <= 0;
  const paymentStatusMeta =
    PAYMENT_STATUS_META[payment?.status || booking.paymentStatus || 'UNPAID'];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/bookings"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-[#1f4d3a]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại Đơn đặt phòng
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-stone-900">
            Thanh toán đơn đặt phòng
          </h1>
        </div>

        {payment?.status === 'PENDING' && !isCancelled && (
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold ${
              secondsLeft <= 180
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>
              {isExpired
                ? 'Hết thời gian giữ chỗ'
                : `Thời gian giữ chỗ còn lại: ${formatCountdown(secondsLeft)}`}
            </span>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left column: Payment Status or Payment Methods */}
        <div className="space-y-5 lg:col-span-7">
          {isPaid || isPayAtProperty || isRefunded ? (
            <div className="overflow-hidden rounded-3xl border border-[#cde2d6] bg-[#fffdf9] shadow-xs dark:border-[#284237] dark:bg-[#141b18]">
              <div className="bg-linear-to-r from-[#1f4d3a] to-[#2a624b] px-6 py-4 text-center text-xs font-bold tracking-wide text-emerald-50 uppercase dark:from-[#0f2920] dark:to-[#183d2f]">
                {isRefunded
                  ? 'Xác nhận hoàn tiền AnStay'
                  : isPayAtProperty
                    ? 'Xác nhận giữ chỗ thanh toán tại Homestay'
                    : 'Xác nhận thanh toán điện tử AnStay'}
              </div>

              <div className="flex flex-col items-center p-6 text-center sm:p-8">
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-full ${
                    isRefunded
                      ? 'bg-[#ece6da] text-[#57534e] dark:bg-[#252e2a] dark:text-[#cbd5cf]'
                      : isPayAtProperty
                        ? 'bg-[#e0effc] text-[#1d4ed8] dark:bg-[#172b45] dark:text-[#7dd3fc]'
                        : 'bg-[#e3f5ec] text-[#166534] dark:bg-[#143527] dark:text-[#6ee7b7]'
                  }`}
                >
                  {isPayAtProperty ? (
                    <Banknote className="h-7 w-7" />
                  ) : (
                    <CheckCircle2 className="h-7 w-7" />
                  )}
                </div>

                <h2 className="mt-4 text-xl font-extrabold text-[#1c1917] dark:text-[#f2f6f4]">
                  {isRefunded
                    ? 'Đơn đặt phòng đã được hoàn tiền'
                    : isPayAtProperty
                      ? 'Đã xác nhận thanh toán khi nhận phòng'
                      : 'Thanh toán thành công!'}
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-[#57534e] dark:text-[#b4c4bd]">
                  {isRefunded
                    ? `Mã hoàn tiền ${payment?.refundCode || ''} đã được ghi nhận cho đơn ${booking.bookingCode}.`
                    : isPayAtProperty
                      ? `Vui lòng chuẩn bị ${formatVnd(booking.pricing.totalPrice)} tiền mặt khi làm thủ tục nhận phòng tại ${booking.homestayTitle}.`
                      : `Đơn đặt phòng ${booking.bookingCode} đã được thanh toán qua ${
                          payment ? PAYMENT_METHOD_LABELS[payment.method] : ''
                        } và xác nhận tự động.`}
                </p>

                <div className="mt-5 grid w-full max-w-md gap-2.5 rounded-2xl border border-[#e6dcc9] bg-[#f6f1e7] p-4 text-left text-xs dark:border-[#2a3b34] dark:bg-[#1b2420]">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6b6359] dark:text-[#9eb3aa]">
                      Mã giao dịch
                    </span>
                    <span className="font-mono font-bold text-[#1f4d3a] dark:text-[#6ee7b7]">
                      {payment?.transactionCode}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6b6359] dark:text-[#9eb3aa]">
                      Trạng thái
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${paymentStatusMeta.className}`}
                    >
                      {paymentStatusMeta.label}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6b6359] dark:text-[#9eb3aa]">
                      Tổng tiền
                    </span>
                    <span className="font-extrabold text-[#1c1917] dark:text-[#f4b98a]">
                      {formatVnd(booking.pricing.totalPrice)}
                    </span>
                  </div>
                  {payment?.paidAt && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#6b6359] dark:text-[#9eb3aa]">
                        Thời gian
                      </span>
                      <span className="font-semibold text-[#1c1917] dark:text-[#f2f6f4]">
                        {formatDateTimeDMY(payment.paidAt)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setReceiptOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#d6cbb8] bg-[#faf6ee] px-5 py-2.5 text-xs font-bold text-[#292524] transition-colors hover:bg-[#efe8da] dark:border-[#32463e] dark:bg-[#1e2924] dark:text-[#e6efeb] dark:hover:bg-[#26352e] cursor-pointer"
                  >
                    <Printer className="h-4 w-4" />
                    Xem &amp; In biên lai
                  </button>
                  <Link
                    href="/bookings"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1f4d3a] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#173b2c] dark:bg-[#2d7a59] dark:hover:bg-[#358f68]"
                  >
                    Xem Đơn đặt phòng
                  </Link>
                </div>
              </div>
            </div>
          ) : isCancelled ? (
            <div className="rounded-3xl border border-red-200 bg-white p-6 text-center shadow-xs sm:p-8">
              <XCircle className="mx-auto h-12 w-12 text-red-500" />
              <h2 className="mt-3 text-lg font-extrabold text-stone-900">
                Đơn đặt phòng đã bị hủy
              </h2>
              <p className="mt-1.5 text-sm text-stone-600">
                {payment?.failureReason
                  ? `${payment.failureReason}. Đơn đặt phòng ${booking.bookingCode} đã chuyển sang trạng thái Đã hủy và mở lại lịch phòng.`
                  : 'Bạn không thể tiếp tục thanh toán cho đơn đã hủy này.'}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/bookings"
                  className="inline-flex rounded-full border border-stone-200 bg-white px-5 py-2.5 text-xs font-bold text-stone-700 hover:bg-stone-50"
                >
                  Xem Đơn đặt phòng
                </Link>
                <Link
                  href="/explore"
                  className="inline-flex rounded-full bg-[#1f4d3a] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#173b2c]"
                >
                  Tìm homestay khác
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Payment failed banner */}
              {payment?.status === 'FAILED' && (
                <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-bold">Giao dịch trước chưa thành công</p>
                    <p className="mt-0.5 text-xs">
                      {payment.failureReason ||
                        'Vui lòng thử lại hoặc đổi phương thức thanh toán khác.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Method selector */}
              <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-xs sm:p-6">
                <h2 className="text-base font-bold text-stone-900">
                  1. Chọn phương thức thanh toán
                </h2>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => handleSelectGroup('VIETQR')}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                      selectedGroup === 'VIETQR'
                        ? 'border-[#1f4d3a] bg-[#1f4d3a]/5 ring-2 ring-[#1f4d3a]/20'
                        : 'border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <Landmark className="h-5 w-5 text-[#1f4d3a]" />
                    <span className="mt-2.5 text-sm font-bold text-stone-900">
                      VietQR 24/7
                    </span>
                    <span className="mt-0.5 text-[11px] text-stone-500">
                      Chuyển khoản nhanh qua mã QR ngân hàng
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectGroup('WALLET')}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                      selectedGroup === 'WALLET'
                        ? 'border-[#1f4d3a] bg-[#1f4d3a]/5 ring-2 ring-[#1f4d3a]/20'
                        : 'border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <Smartphone className="h-5 w-5 text-[#d96b43]" />
                    <span className="mt-2.5 text-sm font-bold text-stone-900">
                      Ví điện tử
                    </span>
                    <span className="mt-0.5 text-[11px] text-stone-500">
                      Thanh toán nhanh qua MoMo / VNPay
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectGroup('CASH_ON_ARRIVAL')}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                      selectedGroup === 'CASH_ON_ARRIVAL'
                        ? 'border-[#1f4d3a] bg-[#1f4d3a]/5 ring-2 ring-[#1f4d3a]/20'
                        : 'border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <Banknote className="h-5 w-5 text-emerald-700" />
                    <span className="mt-2.5 text-sm font-bold text-stone-900">
                      Khi nhận phòng
                    </span>
                    <span className="mt-0.5 text-[11px] text-stone-500">
                      Thanh toán tiền mặt trực tiếp tại Homestay
                    </span>
                  </button>
                </div>

                {/* Method details */}
                <div className="mt-6">
                  {selectedGroup === 'VIETQR' && (
                    <div className="space-y-4">
                      {payment?.vietQr ? (
                        <VietQrCard instruction={payment.vietQr} />
                      ) : (
                        <div className="flex items-center justify-center py-8">
                          <Loader2 className="h-5 w-5 animate-spin text-[#1f4d3a]" />
                        </div>
                      )}

                      {isExpired ? (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => createOrSwitchIntent('VIETQR')}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1f4d3a] px-5 py-3 text-sm font-bold text-white hover:bg-[#173b2c] cursor-pointer"
                        >
                          <RefreshCw className="h-4 w-4" />
                          Gia hạn phiên giữ chỗ 15 phút
                        </button>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleConfirmSandbox('SUCCESS')}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1f4d3a] px-5 py-3 text-sm font-bold text-white hover:bg-[#173b2c] disabled:opacity-60 cursor-pointer"
                          >
                            {submitting ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                            Xác nhận đã chuyển khoản
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleConfirmSandbox('CANCELLED')}
                            className="rounded-2xl border border-stone-200 bg-white px-4 py-3 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-60 cursor-pointer"
                          >
                            Hủy giao dịch
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {selectedGroup === 'WALLET' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => handleSelectWalletProvider('MOMO')}
                          className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                            walletProvider === 'MOMO'
                              ? 'border-[#a50064] bg-[#a50064]/5 ring-2 ring-[#a50064]/20'
                              : 'border-stone-200 hover:border-stone-300'
                          }`}
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#a50064] text-xs font-extrabold text-white">
                            MoMo
                          </span>
                          <div>
                            <p className="text-sm font-bold text-stone-900">
                              Ví MoMo
                            </p>
                            <p className="text-[11px] text-stone-500">
                              Quét QR / Ứng dụng MoMo
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSelectWalletProvider('VNPAY')}
                          className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                            walletProvider === 'VNPAY'
                              ? 'border-[#005baa] bg-[#005baa]/5 ring-2 ring-[#005baa]/20'
                              : 'border-stone-200 hover:border-stone-300'
                          }`}
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#005baa] text-[11px] font-extrabold text-white">
                            VNPAY
                          </span>
                          <div>
                            <p className="text-sm font-bold text-stone-900">
                              Cổng VNPay
                            </p>
                            <p className="text-[11px] text-stone-500">
                              VNPay-QR / Ví &amp; Ngân hàng
                            </p>
                          </div>
                        </button>
                      </div>

                      <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-stone-800">
                            {walletProvider === 'MOMO'
                              ? 'Thông tin thanh toán Ví MoMo'
                              : 'Thông tin thanh toán cổng VNPay'}
                          </span>
                        </div>
                        {payment?.wallet && (
                          <div className="mt-3 space-y-1.5 text-stone-600">
                            <p>
                              Mã đối soát:{' '}
                              <span className="font-mono font-bold text-stone-900">
                                {payment.wallet.partnerOrderId}
                              </span>
                            </p>
                            <p>Nội dung: {payment.wallet.description}</p>
                          </div>
                        )}
                      </div>

                      {isExpired ? (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => createOrSwitchIntent(walletProvider)}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1f4d3a] px-5 py-3 text-sm font-bold text-white hover:bg-[#173b2c] cursor-pointer"
                        >
                          <RefreshCw className="h-4 w-4" />
                          Gia hạn phiên thanh toán
                        </button>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleConfirmSandbox('SUCCESS')}
                            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white disabled:opacity-60 cursor-pointer ${
                              walletProvider === 'MOMO'
                                ? 'bg-[#a50064] hover:bg-[#8a0053]'
                                : 'bg-[#005baa] hover:bg-[#004a8c]'
                            }`}
                          >
                            {submitting ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                            Thanh toán qua{' '}
                            {walletProvider === 'MOMO' ? 'MoMo' : 'VNPay'}{' '}
                            ({formatVnd(booking.pricing.totalPrice)})
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleConfirmSandbox('CANCELLED')}
                            className="rounded-2xl border border-stone-200 bg-white px-4 py-3 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-60 cursor-pointer"
                          >
                            Hủy giao dịch
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {selectedGroup === 'CASH_ON_ARRIVAL' && (
                    <div className="space-y-4">
                      <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 text-sm text-stone-700">
                        <p className="font-bold text-stone-900">
                          Thanh toán tiền mặt trực tiếp tại Homestay
                        </p>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-stone-600">
                          <li>
                            Không cần chuyển khoản trước — bạn thanh toán đủ{' '}
                            <strong>{formatVnd(booking.pricing.totalPrice)}</strong>{' '}
                            cho Chủ Homestay khi làm thủ tục nhận phòng.
                          </li>
                          <li>
                            Chủ Homestay sẽ xác nhận lịch giữ phòng và cập nhật biên lai
                            ngay khi nhận tiền mặt.
                          </li>
                          <li>
                            Miễn phí hủy phòng trước ngày nhận phòng tại trang Đơn đặt
                            phòng.
                          </li>
                        </ul>
                      </div>

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleConfirmCashOnArrival}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1f4d3a] px-5 py-3 text-sm font-bold text-white hover:bg-[#173b2c] disabled:opacity-60 cursor-pointer"
                      >
                        {submitting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Banknote className="h-4 w-4" />
                        )}
                        Xác nhận thanh toán khi nhận phòng
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-4 text-xs text-emerald-900">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                <div>
                  <p className="font-bold">Bảo vệ thanh toán &amp; Hoàn tiền tự động</p>
                  <p className="mt-0.5 text-emerald-800/90">
                    Nếu đơn đặt phòng đã thanh toán bị hủy, hệ thống sẽ tự động lập phiếu
                    hoàn tiền và gửi thông báo trực tiếp đến tài khoản của bạn.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right column: Booking summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-xs">
            <div
              className={`bg-linear-to-br ${booking.homestayGradient} p-5 text-white`}
            >
              <span className="rounded-md bg-black/25 px-2.5 py-1 font-mono text-[11px] font-bold">
                {booking.bookingCode}
              </span>
              <h2 className="mt-2.5 text-lg font-extrabold">
                {booking.homestayTitle}
              </h2>
              <p className="mt-1 flex items-center gap-1 text-xs text-white/90">
                <MapPin className="h-3.5 w-3.5" />
                {booking.homestayCity}
              </p>
            </div>

            <div className="space-y-4 p-5">
              <div className="space-y-2 text-xs text-stone-600">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4 text-[#1f4d3a]" />
                    Nhận → Trả phòng
                  </span>
                  <span className="font-bold text-stone-900">
                    {formatDateDMY(booking.checkIn)} →{' '}
                    {formatDateDMY(booking.checkOut)}
                  </span>
                </div>
                {booking.checkInTime && (
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-[#1f4d3a]" />
                      Giờ nhận phòng dự kiến
                    </span>
                    <span className="font-bold text-stone-900">
                      {booking.checkInTime}
                    </span>
                  </div>
                )}
                {booking.guestPhone && (
                  <div className="flex items-center justify-between">
                    <span>SĐT liên hệ</span>
                    <span className="font-mono font-bold text-stone-900">
                      {booking.guestPhone}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-stone-400" />
                    Số khách &amp; số đêm
                  </span>
                  <span className="font-bold text-stone-900">
                    {booking.guests} khách • {booking.pricing.nights} đêm
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Trạng thái thanh toán</span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${paymentStatusMeta.className}`}
                  >
                    {paymentStatusMeta.label}
                  </span>
                </div>
              </div>

              <div className="space-y-2 border-t border-stone-100 pt-4 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>
                    {formatVnd(booking.pricing.pricePerNight)} ×{' '}
                    {booking.pricing.nights} đêm
                  </span>
                  <span className="font-semibold text-stone-800">
                    {formatVnd(booking.pricing.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Phí dọn dẹp</span>
                  <span className="font-semibold text-stone-800">
                    {formatVnd(booking.pricing.cleaningFee)}
                  </span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Phí dịch vụ AnStay (8%)</span>
                  <span className="font-semibold text-stone-800">
                    {formatVnd(booking.pricing.serviceFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-extrabold text-[#1f4d3a]">
                  <span>Tổng cộng</span>
                  <span>{formatVnd(booking.pricing.totalPrice)}</span>
                </div>
                <p className="text-right text-[11px] italic text-stone-500">
                  {numberToVietnameseWords(booking.pricing.totalPrice)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <PaymentReceiptModal
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        booking={booking}
        payment={payment}
      />
    </div>
  );
}
