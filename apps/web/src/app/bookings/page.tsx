'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Loader2,
  MapPin,
  RefreshCw,
  Users,
  XCircle,
} from 'lucide-react';
import { Booking, BookingStatus } from '@homestay/shared-types';
import { useAuth } from '@/components/providers/auth-provider';
import { BOOKING_STATUS_META, formatDateDMY, formatVnd } from '@/lib/format';

export default function BookingsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [activeTab, setActiveTab] = useState<'guest' | 'host'>('guest');
  const [guestBookings, setGuestBookings] = useState<Booking[]>([]);
  const [hostBookings, setHostBookings] = useState<Booking[]>([]);
  const [fetching, setFetching] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isHost = user?.role === 'HOST' || user?.role === 'ADMIN';

  const loadBookings = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    setError(null);

    try {
      const [guestRes, hostRes] = await Promise.all([
        fetch('/api/bookings/mine', { cache: 'no-store' }),
        isHost
          ? fetch('/api/bookings/host', { cache: 'no-store' })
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
    } catch {
      setError('Không thể tải danh sách đơn đặt phòng.');
    } finally {
      setFetching(false);
    }
  }, [user, isHost]);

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
    bookingId: string,
    status: BookingStatus
  ) => {
    setUpdatingId(bookingId);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Cập nhật trạng thái thất bại');
        return;
      }
      await loadBookings();
    } catch {
      setError('Không thể cập nhật trạng thái đơn đặt phòng.');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#1f4d3a]" />
      </div>
    );
  }

  const displayedList = activeTab === 'host' ? hostBookings : guestBookings;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Quản lý Đơn đặt phòng
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Theo dõi lịch trình lưu trú và trạng thái xác nhận từ Booking Service.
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
        <div className="mt-6 inline-flex rounded-2xl border border-stone-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab('host')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'host'
                ? 'bg-[#1f4d3a] text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Khách đặt phòng của tôi ({hostBookings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guest')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'guest'
                ? 'bg-[#1f4d3a] text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Chuyến đi tôi đã đặt ({guestBookings.length})
          </button>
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
            <div key={i} className="h-36 animate-pulse rounded-3xl bg-stone-200/70" />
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
            const isBusy = updatingId === booking.id;

            return (
              <div
                key={booking.id}
                className="overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-xs"
              >
                <div className="grid sm:grid-cols-12">
                  <div
                    className={`flex flex-col justify-between bg-gradient-to-br ${booking.homestayGradient} p-5 text-white sm:col-span-4`}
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
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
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
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Users className="h-4 w-4 text-stone-400" />
                          {booking.guests} khách
                        </span>
                      </div>

                      {activeTab === 'host' && (
                        <p className="mt-2 text-xs text-stone-600">
                          Khách đặt: <strong>{booking.guestName}</strong>
                          {booking.guestPhone ? ` • SĐT: ${booking.guestPhone}` : ''}
                        </p>
                      )}

                      {booking.note && (
                        <p className="mt-2 rounded-xl bg-[#faf8f5] px-3 py-2 text-xs text-stone-600">
                          Ghi chú: {booking.note}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 pt-3">
                      {activeTab === 'host' && booking.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleStatusChange(booking.id, 'CONFIRMED')
                          }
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
                          onClick={() =>
                            handleStatusChange(booking.id, 'CANCELLED')
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Hủy đặt phòng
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
    </div>
  );
}
