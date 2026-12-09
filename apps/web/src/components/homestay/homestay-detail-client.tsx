'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Bath,
  BedDouble,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Expand,
  Heart,
  Loader2,
  MapPin,
  MessageCircle,
  Scale,
  Share2,
  ShieldCheck,
  Star,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import {
  AvailabilityCheckResponse,
  Homestay,
} from '@homestay/shared-types';
import {
  AMENITY_LABELS,
  CATEGORY_LABELS,
  formatDateDMY,
  formatVnd,
  getDefaultDates,
} from '@/lib/format';
import { useAuth } from '@/components/providers/auth-provider';
import { useExperience } from '@/components/providers/experience-provider';
import { DateInputDMY } from '@/components/ui/date-input-dmy';

// Code-splitting heavy below-the-fold widgets for faster Time-to-Interactive
const ReviewsSection = dynamic(
  () =>
    import('@/components/homestay/reviews-section').then(
      (mod) => mod.ReviewsSection
    ),
  {
    loading: () => (
      <div className="h-64 animate-pulse rounded-3xl bg-stone-200/70" />
    ),
  }
);

const GoogleMapEmbed = dynamic(
  () =>
    import('@/components/homestay/google-map-embed').then(
      (mod) => mod.GoogleMapEmbed
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-80 animate-pulse rounded-2xl bg-stone-200/70" />
    ),
  }
);

function computeQuickRange(mode: 'weekend' | '2nights' | '3nights'): {
  checkIn: string;
  checkOut: string;
} {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  if (mode === 'weekend') {
    const day = now.getDay();
    const daysToFri = (5 - day + 7) % 7 || 7;
    const fri = new Date(now.getTime() + daysToFri * 86_400_000);
    const sun = new Date(fri.getTime() + 2 * 86_400_000);
    return { checkIn: fmt(fri), checkOut: fmt(sun) };
  }

  const start = new Date(now.getTime() + 1 * 86_400_000);
  const nights = mode === '2nights' ? 2 : 3;
  const end = new Date(start.getTime() + nights * 86_400_000);
  return { checkIn: fmt(start), checkOut: fmt(end) };
}

interface HomestayDetailClientProps {
  homestayId: string;
  initialHomestay?: Homestay | null;
}

const CHECKIN_TIME_SLOTS: string[] = Array.from({ length: 48 }, (_, index) => {
  const totalMins = index * 30;
  const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const mm = String(totalMins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
});

const PHONE_REGEX = /^[0-9+\-\s().]{9,20}$/;

export function HomestayDetailClient({
  homestayId,
  initialHomestay = null,
}: HomestayDetailClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const {
    isFavorite,
    toggleFavorite,
    isComparing,
    toggleCompare,
    recordRecentlyViewed,
    showToast,
  } = useExperience();

  const defaults = getDefaultDates();

  const [homestay, setHomestay] = useState<Homestay | null>(initialHomestay);
  const [loading, setLoading] = useState(!initialHomestay);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [checkIn, setCheckIn] = useState(
    searchParams.get('checkIn') || defaults.checkIn
  );
  const [checkOut, setCheckOut] = useState(
    searchParams.get('checkOut') || defaults.checkOut
  );
  const [checkInTime, setCheckInTime] = useState('');
  const [guests, setGuests] = useState(
    Number(searchParams.get('guests') || 2)
  );
  const [guestPhone, setGuestPhone] = useState('');
  const [note, setNote] = useState('');

  const [availability, setAvailability] =
    useState<AvailabilityCheckResponse | null>(null);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(
    null
  );

  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingSuccessCode, setBookingSuccessCode] = useState<string | null>(
    null
  );
  const [startingChat, setStartingChat] = useState(false);
  const [activePhoto, setActivePhoto] = useState<string | null>(
    initialHomestay?.coverImageUrl || initialHomestay?.images?.[0] || null
  );
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const updateBookingDates = (nextCheckIn: string, nextCheckOut: string) => {
    if (nextCheckIn !== checkIn || nextCheckOut !== checkOut) {
      setAvailability(null);
      setAvailabilityError(null);
      setBookingError(null);
    }
    setCheckIn(nextCheckIn);
    setCheckOut(nextCheckOut);
  };

  const handleShare = async () => {
    if (!homestay) return;
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${homestay.title} — AnStay`,
          text: homestay.subtitle,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Đã sao chép liên kết chia sẻ homestay!');
    } catch {
      showToast('Không thể sao chép liên kết');
    }
  };

  const handleStartChat = async () => {
    if (!homestay) return;
    if (!user) {
      router.push('/login');
      return;
    }
    setStartingChat(true);
    try {
      const res = await fetch('/api/chat/conversations', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-user-name': encodeURIComponent(user.fullName),
        },
        body: JSON.stringify({
          homestayId: homestay.id,
          homestayTitle: homestay.title,
          recipientId: homestay.hostId,
          recipientName: homestay.hostName,
          recipientRole: 'HOST',
        }),
      });
      if (res.ok) {
        const json = await res.json();
        router.push(
          `/messages?conversationId=${encodeURIComponent(
            json.data.conversation.id
          )}`
        );
      }
    } finally {
      setStartingChat(false);
    }
  };

  useEffect(() => {
    if (initialHomestay && initialHomestay.id === homestayId) {
      recordRecentlyViewed(initialHomestay);
      return;
    }

    let active = true;
    setLoading(true);
    fetch(`/api/homestays/${encodeURIComponent(homestayId)}`, {
      cache: 'no-store',
    })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json?.error?.message || 'Không tìm thấy homestay');
        }
        if (active) {
          const loaded = json.data.homestay as Homestay;
          setHomestay(loaded);
          setActivePhoto(loaded.coverImageUrl || loaded.images?.[0] || null);
          recordRecentlyViewed(loaded);
        }
      })
      .catch((err) => {
        if (active) setLoadError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [homestayId, initialHomestay, recordRecentlyViewed]);

  // Keyboard navigation for Photo Lightbox
  useEffect(() => {
    if (!lightboxOpen || !homestay?.images?.length) return;
    const gallery = homestay.images;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      } else if (e.key === 'ArrowRight') {
        const idx = gallery.indexOf(activePhoto || gallery[0]);
        setActivePhoto(gallery[(idx + 1) % gallery.length]);
      } else if (e.key === 'ArrowLeft') {
        const idx = gallery.indexOf(activePhoto || gallery[0]);
        setActivePhoto(gallery[(idx - 1 + gallery.length) % gallery.length]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, homestay, activePhoto]);

  // Real-time availability + pricing check via booking-service
  useEffect(() => {
    if (!homestay || !checkIn || !checkOut || checkOut <= checkIn) {
      setAvailability(null);
      setAvailabilityError(null);
      setCheckingAvail(false);
      return;
    }

    let active = true;
    setAvailability(null);
    setAvailabilityError(null);
    setCheckingAvail(true);
    const qs = new URLSearchParams({
      homestayId: homestay.id,
      checkIn,
      checkOut,
    });

    fetch(`/api/bookings/availability?${qs.toString()}`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          if (active) {
            setAvailabilityError(
              json?.error?.message || 'Không thể kiểm tra lịch trống.'
            );
          }
          return;
        }
        if (!json?.data) {
          if (active) {
            setAvailabilityError(
              'Dữ liệu kiểm tra lịch trống nhận được không hợp lệ.'
            );
          }
          return;
        }
        if (active) setAvailability(json.data);
      })
      .catch(() => {
        if (active) {
          setAvailability(null);
          setAvailabilityError(
            'Không thể kết nối để kiểm tra lịch trống.'
          );
        }
      })
      .finally(() => {
        if (active) setCheckingAvail(false);
      });

    return () => {
      active = false;
    };
  }, [homestay, checkIn, checkOut]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!homestay) return;

    if (!user) {
      router.push('/login');
      return;
    }

    if (checkingAvail || !availability) {
      setBookingError('Vui lòng đợi kiểm tra lịch trống trước khi đặt phòng.');
      return;
    }

    if (!availability.available) {
      setBookingError('Khoảng ngày này hiện không còn phòng trống.');
      return;
    }

    if (!checkInTime) {
      setBookingError('Vui lòng chọn khung giờ nhận phòng dự kiến.');
      return;
    }

    const trimmedPhone = guestPhone.trim();
    if (!trimmedPhone) {
      setBookingError('Vui lòng nhập số điện thoại liên hệ (không được bỏ trống).');
      return;
    }

    if (!PHONE_REGEX.test(trimmedPhone)) {
      setBookingError(
        'Số điện thoại chưa đúng định dạng (tối thiểu 9 chữ số, ví dụ: 0901234567).'
      );
      return;
    }

    setBookingSubmitting(true);
    setBookingError(null);

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-user-name': encodeURIComponent(user.fullName),
        },
        body: JSON.stringify({
          homestayId: homestay.id,
          checkIn,
          checkOut,
          checkInTime,
          guests,
          guestPhone: trimmedPhone,
          note,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setBookingError(
          json?.error?.message || 'Đặt phòng chưa thành công, vui lòng thử lại.'
        );
        return;
      }

      const createdBooking = json.data.booking;
      setBookingSuccessCode(createdBooking.bookingCode);
      router.push(`/checkout/${encodeURIComponent(createdBooking.id)}`);
    } catch {
      setBookingError('Không thể kết nối tới dịch vụ đặt phòng.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#1f4d3a]" />
      </div>
    );
  }

  if (loadError || !homestay) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-stone-800">
          {loadError || 'Không tìm thấy homestay'}
        </h1>
        <Link
          href="/explore"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#1f4d3a] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh sách
        </Link>
      </div>
    );
  }

  const favorited = isFavorite(homestay.id);
  const comparing = isComparing(homestay.id);
  const galleryImages =
    homestay.images && homestay.images.length > 0
      ? homestay.images
      : activePhoto
        ? [activePhoto]
        : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-24 sm:px-6 lg:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-[#1f4d3a]"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại khám phá homestay
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleFavorite(homestay.id, homestay.title)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              favorited
                ? 'border-rose-200 bg-rose-50 text-rose-600'
                : 'border-stone-200 bg-white text-stone-700 hover:border-rose-200 hover:text-rose-600'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${favorited ? 'fill-rose-500 text-rose-500' : ''}`}
            />
            {favorited ? 'Đã lưu' : 'Lưu yêu thích'}
          </button>

          <button
            type="button"
            onClick={() => toggleCompare(homestay)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              comparing
                ? 'border-[#1f4d3a] bg-[#1f4d3a] text-white'
                : 'border-stone-200 bg-white text-stone-700 hover:border-[#1f4d3a] hover:text-[#1f4d3a]'
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
            {comparing ? 'Đang so sánh' : 'So sánh'}
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#1f4d3a] hover:text-[#1f4d3a] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            Chia sẻ
          </button>
        </div>
      </div>

      {/* Hero Visual Banner */}
      <div
        className={`relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br ${homestay.coverGradient} p-6 text-white shadow-lg sm:p-10 ${
          activePhoto
            ? 'flex min-h-[300px] flex-col justify-end sm:min-h-[380px]'
            : ''
        }`}
      >
        {activePhoto && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activePhoto}
              alt={homestay.title}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="absolute right-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full bg-black/50 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-black/70 cursor-pointer"
            >
              <Expand className="h-3.5 w-3.5" />
              Phóng to ảnh
              {galleryImages.length > 1 ? ` (${galleryImages.length})` : ''}
            </button>
          </>
        )}

        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              {homestay.highlightTag}
            </span>
            <span className="rounded-full bg-black/30 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              {CATEGORY_LABELS[homestay.category]}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
              {homestay.rating.toFixed(1)} ({homestay.reviewCount} đánh giá)
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {homestay.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/90 sm:text-base">
            {homestay.subtitle}
          </p>
          <a
            href="#vi-tri-ban-do"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-white/95 underline-offset-4 hover:underline"
          >
            <MapPin className="h-4 w-4 shrink-0" />
            {homestay.address} — Xem trên bản đồ
          </a>
        </div>
      </div>

      {/* Interactive Photo Gallery Thumbnails */}
      {homestay.images && homestay.images.length > 1 && (
        <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
          {homestay.images.map((imgUrl, idx) => {
            const selected = activePhoto === imgUrl;
            const isCover = homestay.coverImageUrl === imgUrl;
            return (
              <button
                key={`${idx}-${imgUrl.slice(0, 20)}`}
                type="button"
                onClick={() => setActivePhoto(imgUrl)}
                className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl border-2 transition-all cursor-pointer ${
                  selected
                    ? 'border-[#1f4d3a] ring-2 ring-[#1f4d3a]/25'
                    : 'border-transparent opacity-75 hover:opacity-100'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imgUrl}
                  alt={`${homestay.title} - ảnh ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                {isCover && (
                  <span className="absolute bottom-1 left-1 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-bold text-white">
                    Ảnh bìa
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Content + Sticky Booking Panel */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-stone-200/80 bg-white p-4 text-center">
            <div>
              <Users className="mx-auto h-5 w-5 text-[#1f4d3a]" />
              <p className="mt-1 text-sm font-bold text-stone-900">
                Tối đa {homestay.maxGuests} khách
              </p>
            </div>
            <div>
              <BedDouble className="mx-auto h-5 w-5 text-[#1f4d3a]" />
              <p className="mt-1 text-sm font-bold text-stone-900">
                {homestay.bedrooms} phòng ngủ
              </p>
            </div>
            <div>
              <Bath className="mx-auto h-5 w-5 text-[#1f4d3a]" />
              <p className="mt-1 text-sm font-bold text-stone-900">
                {homestay.bathrooms} phòng tắm
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200/80 bg-white p-6">
            <h2 className="text-lg font-bold text-stone-900">
              Giới thiệu không gian
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-stone-600">
              {homestay.description}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/60 bg-[#faf8f5] p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1f4d3a] text-white">
                  <UserIcon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs text-stone-500">Chủ Homestay</p>
                  <p className="text-sm font-bold text-stone-900">
                    {homestay.hostName}
                  </p>
                </div>
              </div>

              {user?.id !== homestay.hostId && (
                <button
                  type="button"
                  disabled={startingChat}
                  onClick={handleStartChat}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#1f4d3a]/30 bg-white px-4 py-2 text-xs font-semibold text-[#1f4d3a] transition-colors hover:bg-[#1f4d3a] hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  {startingChat ? 'Đang mở...' : 'Nhắn tin với Chủ nhà'}
                </button>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200/80 bg-white p-6">
            <h2 className="text-lg font-bold text-stone-900">
              Tiện nghi nổi bật
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {homestay.amenities.map((amenity) => (
                <div
                  key={amenity}
                  className="flex items-center gap-2 rounded-xl border border-stone-200/70 bg-[#faf8f5] px-3 py-2.5 text-xs font-semibold text-stone-700"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1f4d3a]" />
                  {AMENITY_LABELS[amenity]}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200/80 bg-white p-6">
            <h2 className="text-lg font-bold text-stone-900">Nội quy nhà</h2>
            <ul className="mt-3 space-y-2 text-sm text-stone-600">
              {homestay.houseRules.map((rule) => (
                <li key={rule} className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#d96b43]" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            id="vi-tri-ban-do"
            className="scroll-mt-24 rounded-3xl border border-stone-200/80 bg-white p-6"
          >
            <div className="mb-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-stone-900">
                <MapPin className="h-5 w-5 text-[#d96b43]" />
                Vị trí trên bản đồ
              </h2>
              <p className="mt-1 text-xs text-stone-500">
                Xem vị trí trực quan trên Google Maps, chuyển chế độ vệ tinh hoặc
                lấy chỉ đường nhanh đến homestay.
              </p>
            </div>
            <GoogleMapEmbed
              title={homestay.title}
              address={homestay.address}
              city={homestay.city}
              location={homestay.location}
              heightClass="h-80 sm:h-96"
              zoom={15}
            />
          </div>

          <ReviewsSection
            homestayId={homestay.id}
            hostId={homestay.hostId}
          />
        </div>

        {/* Right Sticky Booking Form */}
        <div id="booking-panel" className="scroll-mt-24 lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xl shadow-stone-200/60">
            <div className="flex items-baseline justify-between border-b border-stone-100 pb-4">
              <div>
                <span className="text-2xl font-extrabold text-[#1f4d3a]">
                  {formatVnd(homestay.pricePerNight)}
                </span>
                <span className="text-sm text-stone-500"> / đêm</span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {homestay.rating.toFixed(1)}
              </span>
            </div>

            {bookingSuccessCode ? (
              <div className="mt-5 space-y-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <CalendarCheck className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-stone-900">
                    Đặt phòng thành công!
                  </h3>
                  <p className="mt-1 text-sm text-stone-600">
                    Mã đặt phòng của bạn:{' '}
                    <code className="rounded bg-stone-100 px-2 py-0.5 font-bold text-[#1f4d3a]">
                      {bookingSuccessCode}
                    </code>
                  </p>
                  <p className="mt-2 text-xs text-stone-500">
                    Đang chuyển sang trang thanh toán giữ chỗ...
                  </p>
                </div>
                <div className="flex flex-col gap-2 pt-2">
                  <Link
                    href="/bookings"
                    className="rounded-xl bg-[#1f4d3a] py-3 text-sm font-semibold text-white hover:bg-[#173b2c]"
                  >
                    Xem đơn đặt phòng của tôi
                  </Link>
                  <button
                    type="button"
                    onClick={() => setBookingSuccessCode(null)}
                    className="rounded-xl border border-stone-200 py-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
                  >
                    Đặt thêm ngày khác
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBook} className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-stone-400">
                    Chọn nhanh:
                  </span>
                  {(
                    [
                      { key: 'weekend', label: 'Cuối tuần này (T6–CN)' },
                      { key: '2nights', label: '2 đêm tới' },
                      { key: '3nights', label: '3 đêm tới' },
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => {
                        const r = computeQuickRange(preset.key);
                        updateBookingDates(r.checkIn, r.checkOut);
                      }}
                      className="rounded-full border border-stone-200 bg-[#faf8f5] px-2.5 py-1 text-[11px] font-semibold text-stone-700 transition-colors hover:border-[#1f4d3a] hover:bg-[#1f4d3a]/10 hover:text-[#1f4d3a] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-stone-600">
                      Nhận phòng
                    </label>
                    <DateInputDMY
                      required
                      ariaLabel="Ngày nhận phòng"
                      value={checkIn}
                      onChange={(value) =>
                        updateBookingDates(value, checkOut)
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-stone-600">
                      Trả phòng
                    </label>
                    <DateInputDMY
                      required
                      ariaLabel="Ngày trả phòng"
                      value={checkOut}
                      min={checkIn}
                      onChange={(value) => updateBookingDates(checkIn, value)}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="booking-checkin-time"
                    className="mb-1 block text-xs font-bold text-stone-600"
                  >
                    Khung giờ nhận phòng dự kiến{' '}
                    <span className="text-red-500" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <select
                    id="booking-checkin-time"
                    required
                    value={checkInTime}
                    onChange={(e) => {
                      setCheckInTime(e.target.value);
                      if (bookingError) setBookingError(null);
                    }}
                    className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2.5 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
                  >
                    <option value="">Chọn khung giờ check-in</option>
                    {CHECKIN_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">
                    Số lượng khách (tối đa {homestay.maxGuests})
                  </label>
                  <select
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2.5 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
                  >
                    {Array.from(
                      { length: homestay.maxGuests },
                      (_, i) => i + 1
                    ).map((num) => (
                      <option key={num} value={num}>
                        {num} khách
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="booking-guest-phone"
                    className="mb-1 block text-xs font-bold text-stone-600"
                  >
                    Số điện thoại liên hệ{' '}
                    <span className="text-red-500" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <input
                    id="booking-guest-phone"
                    type="tel"
                    required
                    minLength={9}
                    maxLength={20}
                    placeholder="VD: 0901 234 567"
                    value={guestPhone}
                    onChange={(e) => {
                      setGuestPhone(e.target.value);
                      if (bookingError) setBookingError(null);
                    }}
                    className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2.5 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">
                    Lời nhắn cho chủ nhà{' '}
                    <span className="font-normal text-stone-400">
                      (Tùy chọn)
                    </span>
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Yêu cầu thêm..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
                  />
                </div>

                {checkOut <= checkIn ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
                    Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.
                  </div>
                ) : checkingAvail ? (
                  <div className="flex items-center gap-2 rounded-xl bg-stone-50 p-3 text-xs text-stone-500">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang kiểm tra lịch trống...
                  </div>
                ) : availabilityError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
                  >
                    {availabilityError}
                  </div>
                ) : availability ? (
                  <div className="space-y-3">
                    {availability.available ? (
                      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        Phòng còn trống trong khoảng ngày này!
                      </div>
                    ) : (
                      <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <p className="font-semibold">{availability.reason}</p>
                          {availability.conflictingRanges?.map((r, i) => (
                            <p key={i} className="mt-0.5 text-[11px]">
                              Đã có lịch: {formatDateDMY(r.checkIn)} →{' '}
                              {formatDateDMY(r.checkOut)}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}

                    {availability.pricing && (
                      <div className="space-y-2 rounded-2xl border border-stone-200/70 bg-[#faf8f5] p-4 text-xs">
                        <div className="flex justify-between text-stone-600">
                          <span>
                            {formatVnd(availability.pricing.pricePerNight)} ×{' '}
                            {availability.pricing.nights} đêm
                          </span>
                          <span className="font-semibold">
                            {formatVnd(availability.pricing.subtotal)}
                          </span>
                        </div>
                        <div className="flex justify-between text-stone-600">
                          <span>Phí dọn dẹp</span>
                          <span className="font-semibold">
                            {formatVnd(availability.pricing.cleaningFee)}
                          </span>
                        </div>
                        <div className="flex justify-between text-stone-600">
                          <span>Phí dịch vụ nền tảng (8%)</span>
                          <span className="font-semibold">
                            {formatVnd(availability.pricing.serviceFee)}
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-stone-200 pt-2.5 text-sm font-extrabold text-stone-900">
                          <span>Tổng cộng</span>
                          <span className="text-[#1f4d3a]">
                            {formatVnd(availability.pricing.totalPrice)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : null}

                {bookingError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                    {bookingError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    bookingSubmitting ||
                    checkOut <= checkIn ||
                    checkingAvail ||
                    !availability?.available
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f4d3a] py-3.5 text-sm font-semibold text-white shadow-md shadow-[#1f4d3a]/20 transition-all hover:bg-[#173b2c] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  {bookingSubmitting && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {!user
                    ? 'Đăng nhập để đặt phòng'
                    : bookingSubmitting
                      ? 'Đang xử lý đặt phòng...'
                      : 'Đặt phòng ngay'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Booking Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 px-4 py-3 shadow-2xl backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div>
            <p className="text-base font-extrabold text-[#1f4d3a]">
              {formatVnd(homestay.pricePerNight)}
              <span className="text-xs font-normal text-stone-500"> / đêm</span>
            </p>
            <p className="text-[11px] font-medium text-stone-500">
              ★ {homestay.rating.toFixed(1)} • {homestay.city}
            </p>
          </div>
          <a
            href="#booking-panel"
            className="rounded-full bg-[#1f4d3a] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#173b2c]"
          >
            Chọn ngày &amp; Đặt
          </a>
        </div>
      </div>

      {/* Full-Screen Photo Lightbox Modal */}
      {lightboxOpen && activePhoto && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xs"
        >
          <button
            type="button"
            aria-label="Đóng xem ảnh"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Ảnh trước"
                onClick={(e) => {
                  e.stopPropagation();
                  const idx = galleryImages.indexOf(activePhoto);
                  setActivePhoto(
                    galleryImages[
                      (idx - 1 + galleryImages.length) % galleryImages.length
                    ]
                  );
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-3 text-white hover:bg-white/25 cursor-pointer"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                aria-label="Ảnh tiếp theo"
                onClick={(e) => {
                  e.stopPropagation();
                  const idx = galleryImages.indexOf(activePhoto);
                  setActivePhoto(
                    galleryImages[(idx + 1) % galleryImages.length]
                  );
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-3 text-white hover:bg-white/25 cursor-pointer"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-5xl overflow-hidden rounded-2xl"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activePhoto}
              alt={homestay.title}
              className="max-h-[82vh] w-auto max-w-full rounded-2xl object-contain"
            />
            {galleryImages.length > 1 && (
              <p className="mt-2 text-center text-xs font-medium text-white/80">
                Ảnh {galleryImages.indexOf(activePhoto) + 1} /{' '}
                {galleryImages.length} — Dùng phím mũi tên ← → để chuyển ảnh
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
