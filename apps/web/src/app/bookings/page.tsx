'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Banknote,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  Receipt,
  RefreshCw,
  RotateCcw,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  Booking,
  BookingStatus,
  HostRevenueSummary,
  PaymentTransaction,
} from '@homestay/shared-types';
import { useAuth } from '@/components/providers/auth-provider';
import {
  BOOKING_STATUS_META,
  formatDateDMY,
  formatVnd,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
} from '@/lib/format';
import { Tabs } from '@/features/shared/components/tabs';
import { PaymentReceiptModal } from '@/components/payment/payment-receipt-modal';

export default function BookingsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [activeTab, setActiveTab] = useState<'guest' | 'host'>('guest');
  const [guestBookings, setGuestBookings] = useState<Booking[]>([]);
  const [hostBookings, setHostBookings] = useState<Booking[]>([]);
  const [paymentsByBooking, setPaymentsByBooking] = useState<
    Record<string, PaymentTransaction>
  >({});
  const [hostRevenue, setHostRevenue] = useState<HostRevenueSummary | null>(
    null
  );
  const [fetching, setFetching] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<Booking | null>(null);

  const userId = user?.id ?? null;
  const isHost = user?.role === 'HOST' || user?.role === 'ADMIN';

  const loadBookings = useCallback(async () => {
    if (!userId) return;
    setFetching(true);
    setError(null);

    try {
      const [guestRes, hostRes, myPaymentsRes, hostPaymentsRes] =
        await Promise.all([
          fetch('/api/bookings/mine', { cache: 'no-store' }),
          isHost
            ? fetch('/api/bookings/host', { cache: 'no-store' })
            : Promise.resolve(null),
          fetch('/api/payments/mine', { cache: 'no-store' }),
          isHost
            ? fetch('/api/payments/host', { cache: 'no-store' })
            : Promise.resolve(null),
        ]);

      if (guestRes.ok) {
        const gJson = await guestRes.json();
        setGuestBookings(gJson?.data?.items || []);
      }

      if (hostRes && hostRes.ok) {
        const hJson = await hostRes.json();
        setHostBookings(hJson?.data?.items || []);
      }

      const nextMap: Record<string, PaymentTransaction> = {};
      const mergePayments = (items: PaymentTransaction[]) => {
        for (const p of items) {
          const existing = nextMap[p.bookingId];
          if (
            !existing ||
            new Date(p.updatedAt).getTime() >=
              new Date(existing.updatedAt).getTime()
          ) {
            nextMap[p.bookingId] = p;
          }
        }
      };

      if (myPaymentsRes.ok) {
        const mpJson = await myPaymentsRes.json();
        mergePayments(mpJson?.data?.items || []);
      }
      if (hostPaymentsRes && hostPaymentsRes.ok) {
        const hpJson = await hostPaymentsRes.json();
        mergePayments(hpJson?.data?.items || []);
        if (hpJson?.data?.summary) {
          setHostRevenue(hpJson.data.summary);
        }
      }
      setPaymentsByBooking(nextMap);
    } catch {
      setError('Không thể tải danh sách đơn đặt phòng.');
    } finally {
      setFetching(false);
    }
  }, [userId, isHost]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (user) {
      if (isHost) setActiveTab('host');
      loadBookings();
    }
  }, [user, isHost, loadBookings]);

  const handleStatusChange = async (
    booking: Booking,
    status: BookingStatus
  ) => {
    setUpdatingId(booking.id);
    setError(null);
    setNotice(null);
    try {
      const wasPaid =
        (paymentsByBooking[booking.id]?.status || booking.paymentStatus) ===
        'PAID';
      const res = await fetch(`/api/bookings/${booking.id}/status`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Cập nhật trạng thái thất bại');
        return;
      }
      if (status === 'CANCELLED' && wasPaid) {
        setNotice(
          `Đơn ${booking.bookingCode} đã được hủy và hệ thống đã tự động lập phiếu hoàn tiền.`
        );
      }
      await loadBookings();
    } catch {
      setError('Không thể cập nhật trạng thái đơn đặt phòng.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCollectCash = async (booking: Booking) => {
    const payment = paymentsByBooking[booking.id];
    const paymentId = payment?.id || booking.paymentId;
    if (!paymentId) {
      setError('Không tìm thấy mã giao dịch tiền mặt để xác nhận.');
      return;
    }

    setUpdatingId(booking.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/payments/${encodeURIComponent(paymentId)}/collect-cash`,
        { method: 'POST' }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Xác nhận thu tiền mặt thất bại.');
        return;
      }
      setNotice(
        `Đã xác nhận thu tiền mặt cho đơn ${booking.bookingCode} (${formatVnd(booking.pricing.totalPrice)}).`
      );
      await loadBookings();
    } catch {
      setError('Không thể kết nối tới dịch vụ thanh toán.');
    } finally {
      setUpdatingId(null);
    }
  };

  const displayedList = useMemo(
    () => (activeTab === 'host' ? hostBookings : guestBookings),
    [activeTab, hostBookings, guestBookings]
  );

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#1f4d3a]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Quản lý Đơn đặt phòng &amp; Thanh toán
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Theo dõi lịch trình lưu trú, trạng thái thanh toán và biên lai điện tử.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadBookings}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${fetching ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
          <Link
            href="/explore"
            className="rounded-full bg-[#1f4d3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173b2c]"
          >
            + Tìm đặt phòng mới
          </Link>
        </div>
      </div>

      {isHost && (
        <Tabs
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as 'guest' | 'host')}
          className="mt-6"
        >
          <Tabs.List>
            <Tabs.Trigger value="host">
              Khách đặt phòng của tôi ({hostBookings.length})
            </Tabs.Trigger>
            <Tabs.Trigger value="guest">
              Chuyến đi tôi đã đặt ({guestBookings.length})
            </Tabs.Trigger>
          </Tabs.List>
        </Tabs>
      )}

      {/* Host revenue overview strip */}
      {isHost && activeTab === 'host' && hostRevenue && (
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <Wallet className="h-4 w-4" />
              Doanh thu đã thanh toán ({hostRevenue.paidCount})
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-[#1f4d3a]">
              {formatVnd(hostRevenue.totalPaidRevenue)}
            </p>
          </div>

          <div className="rounded-2xl border border-blue-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
              <Banknote className="h-4 w-4" />
              Chờ thu tiền mặt ({hostRevenue.cashPendingCount})
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-stone-900">
              {formatVnd(hostRevenue.pendingCashRevenue)}
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
              <RotateCcw className="h-4 w-4" />
              Đã hoàn tiền ({hostRevenue.refundedCount})
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-stone-700">
              {formatVnd(hostRevenue.totalRefunded)}
            </p>
          </div>
        </div>
      )}

      {notice && (
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {fetching ? (
        <div className="mt-6 space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-3xl bg-stone-200/70"
            />
          ))}
        </div>
      ) : displayedList.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-stone-200 bg-white p-12 text-center">
          <Building2 className="mx-auto h-10 w-10 text-stone-300" />
          <h3 className="mt-3 text-lg font-bold text-stone-800">
            {activeTab === 'host'
              ? 'Chưa có khách đặt phòng tại homestay của bạn'
              : 'Bạn chưa có đơn đặt phòng nào'}
          </h3>
          <p className="mt-1 text-sm text-stone-500">
            {activeTab === 'host'
              ? 'Hãy kiểm tra danh sách homestay đã đăng hoặc chia sẻ trang đặt phòng.'
              : 'Khám phá ngay các homestay ấm cúng ở Đà Lạt, Hội An, Sa Pa, Phú Quốc...'}
          </p>
          <Link
            href={activeTab === 'host' ? '/host/homestays' : '/explore'}
            className="mt-5 inline-flex rounded-full bg-[#1f4d3a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#173b2c]"
          >
            {activeTab === 'host' ? 'Quản lý Homestay' : 'Khám phá Homestay ngay'}
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {displayedList.map((booking) => {
            const statusMeta = BOOKING_STATUS_META[booking.status];
            const payment = paymentsByBooking[booking.id] || null;
            const effectivePayStatus =
              booking.paymentStatus &&
              booking.paymentStatus !== 'UNPAID' &&
              (!payment ||
                (booking.paymentId && payment.id !== booking.paymentId))
                ? booking.paymentStatus
                : payment?.status || booking.paymentStatus || 'UNPAID';
            const payMeta = PAYMENT_STATUS_META[effectivePayStatus];
            const effectiveMethod =
              booking.paymentMethod &&
              (!payment ||
                (booking.paymentId && payment.id !== booking.paymentId))
                ? booking.paymentMethod
                : payment?.method || booking.paymentMethod;
            const isBusy = updatingId === booking.id;

            const isCashOnArrival =
              effectivePayStatus === 'PAY_AT_PROPERTY' ||
              effectiveMethod === 'CASH_ON_ARRIVAL';

            const canPayOnline =
              activeTab === 'guest' &&
              booking.status !== 'CANCELLED' &&
              booking.status !== 'COMPLETED' &&
              !isCashOnArrival &&
              (effectivePayStatus === 'UNPAID' ||
                effectivePayStatus === 'PENDING' ||
                effectivePayStatus === 'FAILED' ||
                effectivePayStatus === 'EXPIRED');

            const canViewReceipt =
              effectivePayStatus === 'PAID' ||
              effectivePayStatus === 'PAY_AT_PROPERTY' ||
              effectivePayStatus === 'REFUNDED';

            const canCollectCash =
              activeTab === 'host' &&
              booking.status !== 'CANCELLED' &&
              effectivePayStatus === 'PAY_AT_PROPERTY';

            return (
              <div
                key={booking.id}
                className="overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-xs"
              >
                <div className="grid sm:grid-cols-12">
                  <div
                    className={`flex flex-col justify-between bg-linear-to-br ${booking.homestayGradient} p-5 text-white sm:col-span-4`}
                  >
                    <div>
                      <span className="rounded-md bg-black/25 px-2 py-0.5 font-mono text-[11px] font-bold">
                        {booking.bookingCode}
                      </span>
                      <Link
                        href={`/homestays/${booking.homestayId}`}
                        className="mt-2 block text-lg font-bold hover:underline"
                      >
                        {booking.homestayTitle}
                      </Link>
                    </div>
                    <p className="mt-4 flex items-center gap-1 text-xs text-white/90">
                      <MapPin className="h-3.5 w-3.5" />
                      {booking.homestayCity}
                    </p>
                  </div>

                  <div className="flex flex-col justify-between p-5 sm:col-span-8">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${statusMeta.className}`}
                          >
                            {statusMeta.label}
                          </span>
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${payMeta.className}`}
                          >
                            {payMeta.label}
                          </span>
                        </div>
                        <span className="text-base font-extrabold text-[#1f4d3a]">
                          {formatVnd(booking.pricing.totalPrice)}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-4 text-xs text-stone-600">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <CalendarDays className="h-4 w-4 text-[#1f4d3a]" />
                          {formatDateDMY(booking.checkIn)} →{' '}
                          {formatDateDMY(booking.checkOut)} (
                          {booking.pricing.nights} đêm)
                        </span>
                        {booking.checkInTime && (
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            <Clock className="h-4 w-4 text-[#1f4d3a]" />
                            Nhận phòng: {booking.checkInTime}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Users className="h-4 w-4 text-stone-400" />
                          {booking.guests} khách
                        </span>
                        {effectiveMethod && (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-stone-500">
                            {effectiveMethod === 'CASH_ON_ARRIVAL' ? (
                              <Banknote className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <CreditCard className="h-4 w-4 text-[#d96b43]" />
                            )}
                            {PAYMENT_METHOD_LABELS[effectiveMethod]}
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-xs text-stone-600">
                        {activeTab === 'host' ? (
                          <>
                            Khách đặt: <strong>{booking.guestName}</strong>
                            {booking.guestPhone ? ` • SĐT: ${booking.guestPhone}` : ''}
                          </>
                        ) : (
                          booking.guestPhone && (
                            <>
                              SĐT liên hệ: <strong>{booking.guestPhone}</strong>
                            </>
                          )
                        )}
                      </p>

                      {booking.note && (
                        <p className="mt-2 rounded-xl bg-[#faf8f5] px-3 py-2 text-xs text-stone-600">
                          Ghi chú: {booking.note}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 pt-3">
                      {canPayOnline && (
                        <Link
                          href={`/checkout/${encodeURIComponent(booking.id)}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#d96b43] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#c25b36]"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Thanh toán ngay
                        </Link>
                      )}

                      {canCollectCash && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleCollectCash(booking)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                        >
                          <Banknote className="h-3.5 w-3.5" />
                          Xác nhận đã thu tiền mặt
                        </button>
                      )}

                      {canViewReceipt && (
                        <button
                          type="button"
                          onClick={() => setReceiptTarget(booking)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          Xem biên lai
                        </button>
                      )}

                      {activeTab === 'host' && booking.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(booking, 'CONFIRMED')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f4d3a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173b2c] disabled:opacity-50 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Xác nhận đơn
                        </button>
                      )}

                      {(booking.status === 'PENDING' ||
                        booking.status === 'CONFIRMED') && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(booking, 'CANCELLED')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {effectivePayStatus === 'PAID'
                            ? 'Hủy & Hoàn tiền'
                            : 'Hủy đặt phòng'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {receiptTarget && (
        <PaymentReceiptModal
          open={Boolean(receiptTarget)}
          onClose={() => setReceiptTarget(null)}
          booking={receiptTarget}
          payment={paymentsByBooking[receiptTarget.id] || null}
        />
      )}
    </div>
  );
}
