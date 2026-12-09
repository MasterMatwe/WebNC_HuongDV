'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Heart,
  LayoutGrid,
  Loader2,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  AmenityKey,
  DestinationSummary,
  HomestayCategory,
  HomestaySearchResponse,
  isApiErrorResponse,
} from '@homestay/shared-types';
import {
  AMENITY_LABELS,
  CATEGORY_LABELS,
  formatDateDMY,
  formatVnd,
} from '@/lib/format';
import { HomestayCard } from '@/components/homestay/homestay-card';
import { useExperience } from '@/components/providers/experience-provider';
import { DateInputDMY } from '@/components/ui/date-input-dmy';
import { useDebounce } from '@/features/shared/hooks/use-debounce';
import { usePagination } from '@/features/shared/hooks/use-pagination';

// Code-splitting: load GoogleMapEmbed only when the user opens Map View
const GoogleMapEmbed = dynamic(
  () =>
    import('@/components/homestay/google-map-embed').then(
      (mod) => mod.GoogleMapEmbed
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-[460px] animate-pulse rounded-2xl bg-stone-200/70" />
    ),
  }
);

const FEATURED_AMENITIES: AmenityKey[] = [
  'wifi',
  'pool',
  'kitchen',
  'ac',
  'bbq',
  'mountain_view',
  'sea_view',
  'pet_friendly',
  'workspace',
];

function ExploreContent() {
  const searchParams = useSearchParams();
  const { favoriteIds, recentHomestays } = useExperience();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const debouncedQuery = useDebounce(q, 250);
  const [onlyFavorites, setOnlyFavorites] = useState(
    searchParams.get('favorites') === '1'
  );
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [category, setCategory] = useState<HomestayCategory | ''>(
    (searchParams.get('category') as HomestayCategory) || ''
  );
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || '');
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || '');
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || 0));
  const [maxPrice, setMaxPrice] = useState<string>(
    searchParams.get('maxPrice') || ''
  );
  const [selectedAmenities, setSelectedAmenities] = useState<AmenityKey[]>([]);
  const [sortBy, setSortBy] = useState<
    'popular' | 'price_asc' | 'price_desc' | 'rating'
  >('popular');

  const [destinations, setDestinations] = useState<DestinationSummary[]>([]);
  const [result, setResult] = useState<HomestaySearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>(
    searchParams.get('view') === 'map' ? 'map' : 'grid'
  );
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null);

  const runSearch = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (debouncedQuery.trim()) params.set('q', debouncedQuery.trim());
      if (city) params.set('city', city);
      if (category) params.set('category', category);
      if (checkIn && checkOut && checkOut > checkIn) {
        params.set('checkIn', checkIn);
        params.set('checkOut', checkOut);
      }
      if (guests > 0) params.set('guests', String(guests));
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (selectedAmenities.length > 0) {
        params.set('amenities', selectedAmenities.join(','));
      }
      params.set('sortBy', sortBy);

      const res = await fetch(`/api/search/homestays?${params.toString()}`, {
        cache: 'no-store',
        signal,
      });
      if (signal?.aborted) return;

      const json: unknown = await res.json();
      if (!res.ok) {
        setError(
          isApiErrorResponse(json)
            ? json.error.message
            : 'Không thể tải danh sách homestay'
        );
        return;
      }
      const typed = json as { data: HomestaySearchResponse };
      setResult(typed.data);
      const items = typed.data?.items || [];
      setSelectedMapId((prev) =>
        prev && items.some((h) => h.id === prev) ? prev : items[0]?.id || null
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError('Không thể kết nối tới dịch vụ tìm kiếm.');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [debouncedQuery, city, category, checkIn, checkOut, guests, maxPrice, selectedAmenities, sortBy]);

  useEffect(() => {
    fetch('/api/search/destinations', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data?.destinations) {
          setDestinations(json.data.destinations);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    runSearch(controller.signal);
    return () => controller.abort();
  }, [runSearch]);

  const toggleAmenity = (amenity: AmenityKey) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity)
        ? prev.filter((item) => item !== amenity)
        : [...prev, amenity]
    );
  };

  const resetFilters = () => {
    setQ('');
    setCity('');
    setCategory('');
    setCheckIn('');
    setCheckOut('');
    setGuests(0);
    setMaxPrice('');
    setSelectedAmenities([]);
    setOnlyFavorites(false);
    setSortBy('popular');
  };

  const displayedItems = useMemo(() => {
    if (!result) return [];
    return onlyFavorites
      ? result.items.filter((h) => favoriteIds.includes(h.id))
      : result.items;
  }, [result, onlyFavorites, favoriteIds]);

  const pagination = usePagination(displayedItems, 12);

  const detailQueryParams = new URLSearchParams();
  if (checkIn) detailQueryParams.set('checkIn', checkIn);
  if (checkOut) detailQueryParams.set('checkOut', checkOut);
  if (guests > 0) detailQueryParams.set('guests', String(guests));
  const querySuffix = detailQueryParams.toString()
    ? `?${detailQueryParams.toString()}`
    : '';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header & Main Search Bar */}
      <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              Tìm kiếm &amp; Khám phá Homestay
            </h1>
            <p className="mt-1 text-sm text-stone-500">
              Lọc theo điểm đến, ngày trống thực tế, mức giá và tiện nghi yêu thích.
            </p>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 px-3.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Đặt lại bộ lọc
          </button>
        </div>

        {/* Filter Inputs */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Tìm tên homestay, khu vực (có/không dấu)..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
            />
          </div>

          <div className="lg:col-span-2">
            <DateInputDMY
              ariaLabel="Ngày nhận phòng"
              placeholder="Nhận: dd/mm/yyyy"
              value={checkIn}
              onChange={setCheckIn}
            />
          </div>

          <div className="lg:col-span-2">
            <DateInputDMY
              ariaLabel="Ngày trả phòng"
              placeholder="Trả: dd/mm/yyyy"
              value={checkOut}
              min={checkIn || undefined}
              onChange={setCheckOut}
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2.5 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
            >
              <option value={0}>Mọi số khách</option>
              {[1, 2, 3, 4, 6, 8, 10].map((n) => (
                <option key={n} value={n}>
                  Từ {n} khách
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as 'popular' | 'price_asc' | 'price_desc' | 'rating'
                )
              }
              className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2.5 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
            >
              <option value="popular">Phổ biến nhất</option>
              <option value="rating">Đánh giá cao nhất</option>
              <option value="price_asc">Giá thấp đến cao</option>
              <option value="price_desc">Giá cao đến thấp</option>
            </select>
          </div>
        </div>

        {/* Destinations Quick Pills */}
        {destinations.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500">
              <MapPin className="h-3.5 w-3.5 text-[#d96b43]" />
              Điểm đến:
            </span>
            <button
              type="button"
              onClick={() => setCity('')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                city === ''
                  ? 'bg-[#1f4d3a] text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              Tất cả
            </button>
            {destinations.map((dest) => (
              <button
                key={dest.city}
                type="button"
                onClick={() => setCity(city === dest.city ? '' : dest.city)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  city === dest.city
                    ? 'bg-[#1f4d3a] text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {dest.city} ({dest.count})
              </button>
            ))}
          </div>
        )}

        {/* Secondary Filters: Category, Max Price, Amenities */}
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-stone-100 pt-4">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500">
            <Filter className="h-3.5 w-3.5" />
            Bộ lọc:
          </span>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as HomestayCategory | '')}
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 outline-none"
          >
            <option value="">Tất cả loại hình</option>
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 outline-none"
          >
            <option value="">Mọi mức giá</option>
            <option value="900000">Dưới {formatVnd(900000)}/đêm</option>
            <option value="1200000">Dưới {formatVnd(1200000)}/đêm</option>
            <option value="1500000">Dưới {formatVnd(1500000)}/đêm</option>
            <option value="2000000">Dưới {formatVnd(2000000)}/đêm</option>
          </select>

          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              onlyFavorites
                ? 'border-rose-500 bg-rose-50 text-rose-700'
                : 'border-stone-200 bg-white text-stone-600 hover:border-rose-300 hover:text-rose-600'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                onlyFavorites ? 'fill-rose-500 text-rose-500' : ''
              }`}
            />
            Đã lưu ({favoriteIds.length})
          </button>

          <div className="flex flex-wrap gap-1.5">
            {FEATURED_AMENITIES.map((amenity) => {
              const active = selectedAmenities.includes(amenity);
              return (
                <button
                  key={amenity}
                  type="button"
                  onClick={() => toggleAmenity(amenity)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#1f4d3a] bg-[#1f4d3a]/10 text-[#1f4d3a]'
                      : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                  }`}
                >
                  {AMENITY_LABELS[amenity]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results Meta Bar + View Switcher */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="text-sm font-semibold text-stone-700">
            {loading
              ? 'Đang tìm kiếm homestay phù hợp...'
              : `Tìm thấy ${displayedItems.length} homestay${
                  onlyFavorites ? ' trong danh sách yêu thích' : ''
                }`}
          </p>

          {result?.availabilityChecked && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <CalendarCheck className="h-3.5 w-3.5" />
              Đã lọc lịch trống ({formatDateDMY(checkIn)} →{' '}
              {formatDateDMY(checkOut)})
            </span>
          )}
        </div>

        <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-[#1f4d3a] text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Danh sách
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              viewMode === 'map'
                ? 'bg-[#1f4d3a] text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            Bản đồ Google Maps
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Results Grid or Interactive Google Maps Split View */}
      {loading ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-2xl bg-stone-200/70"
            />
          ))}
        </div>
      ) : displayedItems.length > 0 ? (
        viewMode === 'grid' ? (
          <>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {pagination.paginatedItems.map((homestay) => (
                <HomestayCard
                  key={homestay.id}
                  homestay={homestay}
                  querySuffix={querySuffix}
                />
              ))}
            </div>

            {/* Pagination Bar (scales smoothly for >= 200 items) */}
            {pagination.totalPages > 1 && (
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/80 bg-white px-4 py-3">
                <p className="text-xs font-medium text-stone-500">
                  Hiển thị{' '}
                  <strong className="text-stone-800">
                    {pagination.startIndex + 1}–{pagination.endIndex}
                  </strong>{' '}
                  trên tổng{' '}
                  <strong className="text-stone-800">
                    {pagination.totalItems}
                  </strong>{' '}
                  homestay (Trang {pagination.page}/{pagination.totalPages})
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!pagination.hasPrev}
                    onClick={() => {
                      pagination.prevPage();
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Trước
                  </button>

                  {Array.from(
                    { length: Math.min(5, pagination.totalPages) },
                    (_, idx) => {
                      const startPage = Math.max(
                        1,
                        Math.min(
                          pagination.page - 2,
                          pagination.totalPages - 4
                        )
                      );
                      const pageNum = startPage + idx;
                      if (pageNum > pagination.totalPages) return null;
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => {
                            pagination.setPage(pageNum);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`h-8 min-w-8 rounded-xl px-2.5 text-xs font-bold transition-colors cursor-pointer ${
                            pageNum === pagination.page
                              ? 'bg-[#1f4d3a] text-white'
                              : 'border border-stone-200 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                  )}

                  <button
                    type="button"
                    disabled={!pagination.hasNext}
                    onClick={() => {
                      pagination.nextPage();
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                  >
                    Sau
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          (() => {
            const activeMapHomestay =
              pagination.paginatedItems.find((h) => h.id === selectedMapId) ||
              pagination.paginatedItems[0];
            return (
              <div className="mt-6 grid gap-5 lg:grid-cols-12">
                {/* Left Homestay Selector List (paginated for performance) */}
                <div className="space-y-3 lg:col-span-5 lg:max-h-[600px] lg:overflow-y-auto lg:pr-1">
                  {pagination.paginatedItems.map((h) => {
                    const isSelected = h.id === activeMapHomestay.id;
                    const coverPhoto = h.coverImageUrl || h.images?.[0];
                    return (
                      <div
                        key={h.id}
                        onClick={() => setSelectedMapId(h.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            setSelectedMapId(h.id);
                          }
                        }}
                        className={`flex gap-3.5 overflow-hidden rounded-2xl border-2 bg-white p-3 transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#1f4d3a] shadow-md ring-2 ring-[#1f4d3a]/15'
                            : 'border-stone-200/80 hover:border-stone-300'
                        }`}
                      >
                        <div
                          className={`relative h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br ${h.coverGradient}`}
                        >
                          {coverPhoto && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={coverPhoto}
                              alt={h.title}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="truncate text-sm font-bold text-stone-900">
                              {h.title}
                            </h3>
                            <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-amber-700">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              {h.rating.toFixed(1)}
                            </span>
                          </div>
                          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-stone-500">
                            <MapPin className="h-3 w-3 shrink-0 text-[#d96b43]" />
                            {h.address}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-[#1f4d3a]">
                              {formatVnd(h.pricePerNight)}
                              <span className="text-[11px] font-normal text-stone-400">
                                /đêm
                              </span>
                            </span>
                            <Link
                              href={`/homestays/${h.id}${querySuffix}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-full bg-[#1f4d3a]/10 px-2.5 py-1 text-[11px] font-semibold text-[#1f4d3a] hover:bg-[#1f4d3a] hover:text-white"
                            >
                              Xem phòng
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Right Sticky Interactive Google Map */}
                <div className="lg:col-span-7">
                  <div className="sticky top-24 space-y-3">
                    <GoogleMapEmbed
                      title={activeMapHomestay.title}
                      address={activeMapHomestay.address}
                      city={activeMapHomestay.city}
                      location={activeMapHomestay.location}
                      heightClass="h-[420px] sm:h-[480px]"
                      zoom={15}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-xs">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#d96b43]">
                          Đang ghim trên bản đồ
                        </p>
                        <p className="truncate text-base font-bold text-stone-900">
                          {activeMapHomestay.title}
                        </p>
                        <p className="text-xs text-stone-500">
                          {formatVnd(activeMapHomestay.pricePerNight)} / đêm • Tối
                          đa {activeMapHomestay.maxGuests} khách
                        </p>
                      </div>
                      <Link
                        href={`/homestays/${activeMapHomestay.id}${querySuffix}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#1f4d3a] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#173b2c]"
                      >
                        Xem chi tiết &amp; Đặt phòng
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()
        )
      ) : (
        <div className="mt-8 rounded-3xl border border-stone-200 bg-white p-12 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-stone-300" />
          <h3 className="mt-3 text-lg font-bold text-stone-800">
            Không tìm thấy homestay phù hợp
          </h3>
          <p className="mt-1 text-sm text-stone-500">
            Thử đổi khoảng ngày, mở rộng mức giá hoặc bỏ bớt một số bộ lọc tiện nghi.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#1f4d3a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#173b2c] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Xem tất cả homestay
          </button>
        </div>
      )}

      {/* Recently Viewed Strip */}
      {recentHomestays.length > 0 && (
        <div className="mt-12 border-t border-stone-200/80 pt-8">
          <div className="mb-4 flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#d96b43]" />
            <h2 className="text-base font-bold text-stone-900">
              Bạn vừa xem gần đây
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentHomestays.map((h) => {
              const cover = h.coverImageUrl || h.images?.[0];
              return (
                <Link
                  key={h.id}
                  href={`/homestays/${h.id}`}
                  className="group flex items-center gap-3 rounded-2xl border border-stone-200/80 bg-white p-2.5 shadow-xs transition-all hover:border-[#1f4d3a]/40 hover:shadow-md"
                >
                  <div
                    className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br ${h.coverGradient}`}
                  >
                    {cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt={h.title}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-stone-900 group-hover:text-[#1f4d3a]">
                      {h.title}
                    </p>
                    <p className="text-[11px] text-stone-500">{h.city}</p>
                    <p className="mt-0.5 text-xs font-bold text-[#1f4d3a]">
                      {formatVnd(h.pricePerNight)}/đêm
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#1f4d3a]" />
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
