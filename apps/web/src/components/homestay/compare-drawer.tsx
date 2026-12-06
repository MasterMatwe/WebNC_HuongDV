'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Check,
  MapPin,
  Scale,
  Star,
  X,
} from 'lucide-react';
import { useExperience } from '@/components/providers/experience-provider';
import { AMENITY_LABELS, CATEGORY_LABELS, formatVnd } from '@/lib/format';

export function CompareDrawer() {
  const {
    compareList,
    removeCompare,
    clearCompare,
    compareModalOpen,
    setCompareModalOpen,
  } = useExperience();

  if (compareList.length === 0) return null;

  const minPrice = Math.min(...compareList.map((h) => h.pricePerNight));
  const maxRating = Math.max(...compareList.map((h) => h.rating));

  return (
    <>
      {/* Floating Compare Bar */}
      {!compareModalOpen && (
        <div className="fixed bottom-4 left-4 z-40 max-w-[calc(100vw-2rem)] rounded-2xl border border-stone-200 bg-white/95 p-3 shadow-2xl shadow-stone-400/40 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1f4d3a] text-white">
                <Scale className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-bold text-stone-900">
                  So sánh Homestay ({compareList.length}/3)
                </p>
                <p className="text-[11px] text-stone-500">
                  {compareList.map((h) => h.title).join(' • ')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={compareList.length < 2}
                onClick={() => setCompareModalOpen(true)}
                className="rounded-xl bg-[#1f4d3a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173b2c] disabled:opacity-45 cursor-pointer"
              >
                So sánh ngay
              </button>
              <button
                type="button"
                onClick={clearCompare}
                className="rounded-xl border border-stone-200 px-2.5 py-2 text-xs font-semibold text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {compareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b border-stone-100 px-6 py-4">
              <div className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-[#1f4d3a]" />
                <h2 className="text-lg font-bold text-stone-900">
                  So sánh nhanh Homestay
                </h2>
              </div>
              <button
                type="button"
                aria-label="Đóng bảng so sánh"
                onClick={() => setCompareModalOpen(false)}
                className="rounded-xl p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-6">
              <div
                className={`grid gap-4 ${
                  compareList.length === 2
                    ? 'sm:grid-cols-2'
                    : 'sm:grid-cols-3'
                }`}
              >
                {compareList.map((h) => {
                  const cover = h.coverImageUrl || h.images?.[0];
                  const isBestPrice =
                    compareList.length > 1 && h.pricePerNight === minPrice;
                  const isBestRating =
                    compareList.length > 1 && h.rating === maxRating;

                  return (
                    <div
                      key={h.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-[#faf8f5]"
                    >
                      <div
                        className={`relative h-36 bg-gradient-to-br ${h.coverGradient} p-3 text-white`}
                      >
                        {cover && (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={cover}
                              alt={h.title}
                              className="absolute inset-0 h-full w-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/25" />
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => removeCompare(h.id)}
                          aria-label="Bỏ khỏi so sánh"
                          className="absolute right-2 top-2 z-10 rounded-full bg-black/50 p-1 text-white hover:bg-red-600 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <div className="relative z-10 flex h-full flex-col justify-end">
                          <h3 className="text-base font-bold leading-snug">
                            {h.title}
                          </h3>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-white/90">
                            <MapPin className="h-3 w-3" />
                            {h.city}
                          </p>
                        </div>
                      </div>

                      <div className="flex-1 space-y-3 p-4 text-xs">
                        <div className="flex items-center justify-between border-b border-stone-200/70 pb-2.5">
                          <span className="text-stone-500">Giá / đêm</span>
                          <div className="text-right">
                            <span className="text-sm font-extrabold text-[#1f4d3a]">
                              {formatVnd(h.pricePerNight)}
                            </span>
                            {isBestPrice && (
                              <span className="ml-1.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                Giá tốt nhất
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-b border-stone-200/70 pb-2.5">
                          <span className="text-stone-500">Phí dọn dẹp</span>
                          <span className="font-semibold text-stone-800">
                            {formatVnd(h.cleaningFee)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between border-b border-stone-200/70 pb-2.5">
                          <span className="text-stone-500">Đánh giá</span>
                          <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {h.rating.toFixed(1)}
                            {isBestRating && (
                              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                                Cao nhất
                              </span>
                            )}
                          </span>
                        </div>

                        <div className="flex items-center justify-between border-b border-stone-200/70 pb-2.5">
                          <span className="text-stone-500">Loại hình</span>
                          <span className="font-semibold text-stone-800">
                            {CATEGORY_LABELS[h.category]}
                          </span>
                        </div>

                        <div className="flex items-center justify-between border-b border-stone-200/70 pb-2.5">
                          <span className="text-stone-500">Không gian</span>
                          <span className="font-semibold text-stone-800">
                            {h.maxGuests} khách • {h.bedrooms} PN • {h.bathrooms} PT
                          </span>
                        </div>

                        <div>
                          <p className="mb-1.5 text-stone-500">Tiện nghi:</p>
                          <div className="flex flex-wrap gap-1">
                            {h.amenities.map((a) => (
                              <span
                                key={a}
                                className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-medium text-stone-700"
                              >
                                <Check className="h-3 w-3 text-[#1f4d3a]" />
                                {AMENITY_LABELS[a]}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="p-4 pt-0">
                        <Link
                          href={`/homestays/${h.id}`}
                          onClick={() => setCompareModalOpen(false)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1f4d3a] py-2.5 text-xs font-semibold text-white hover:bg-[#173b2c]"
                        >
                          Xem &amp; Đặt phòng
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
