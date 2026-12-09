'use client';

import React from 'react';
import Link from 'next/link';
import { Bath, BedDouble, Heart, MapPin, Scale, Star, Users } from 'lucide-react';
import { Homestay } from '@homestay/shared-types';
import { AMENITY_LABELS, CATEGORY_LABELS, formatVnd } from '@/lib/format';
import { useExperienceStore } from '@/features/experience/store/use-experience-store';

interface HomestayCardProps {
  homestay: Homestay;
  querySuffix?: string;
}

/**
 * Memoized HomestayCard with granular Zustand selectors so toggling favorite/compare
 * on one card never triggers re-renders on sibling cards in the catalog grid.
 */
export const HomestayCard = React.memo(function HomestayCard({
  homestay,
  querySuffix = '',
}: HomestayCardProps) {
  const favorited = useExperienceStore((s) =>
    s.favoriteIds.includes(homestay.id)
  );
  const comparing = useExperienceStore((s) =>
    s.compareList.some((h) => h.id === homestay.id)
  );
  const toggleFavorite = useExperienceStore((s) => s.toggleFavorite);
  const toggleCompare = useExperienceStore((s) => s.toggleCompare);

  const href = `/homestays/${homestay.id}${querySuffix}`;
  const coverPhoto = homestay.coverImageUrl || homestay.images?.[0];

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#1f4d3a]/30 hover:shadow-lg">
      {/* Wishlist Heart Button */}
      <button
        type="button"
        aria-label={favorited ? 'Bỏ khỏi yêu thích' : 'Lưu vào yêu thích'}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleFavorite(homestay.id, homestay.title);
        }}
        className={`absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-xs transition-transform active:scale-90 cursor-pointer ${
          favorited
            ? 'bg-white text-rose-500 shadow-sm'
            : 'bg-black/35 text-white hover:bg-black/55'
        }`}
      >
        <Heart
          className={`h-4 w-4 ${favorited ? 'fill-rose-500 text-rose-500' : ''}`}
        />
      </button>

      <Link href={href} className="flex flex-1 flex-col">
        <div
          className={`relative flex h-48 flex-col justify-between overflow-hidden bg-gradient-to-br ${homestay.coverGradient} p-4 text-white`}
        >
          {coverPhoto && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverPhoto}
                alt={homestay.title}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/30" />
            </>
          )}

          <div className="relative z-10 flex items-center gap-2 pr-10">
            <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-xs">
              {homestay.highlightTag}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-0.5 text-xs font-semibold backdrop-blur-xs">
              <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
              {homestay.rating.toFixed(1)}
              {homestay.reviewCount > 0 && (
                <span className="text-[10px] text-white/80">
                  ({homestay.reviewCount})
                </span>
              )}
            </span>
          </div>

          <div className="relative z-10 flex items-end justify-between gap-2">
            <p className="flex items-center gap-1 text-xs font-medium text-white/95">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {homestay.city}
            </p>
            <span className="rounded-md bg-black/35 px-2 py-0.5 text-[10px] font-medium text-white/95 backdrop-blur-xs">
              {CATEGORY_LABELS[homestay.category]}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4 pb-3">
          <h3 className="text-base font-bold text-stone-900 transition-colors group-hover:text-[#1f4d3a]">
            {homestay.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-500">
            {homestay.subtitle}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-stone-400" />
              {homestay.maxGuests} khách
            </span>
            <span className="inline-flex items-center gap-1">
              <BedDouble className="h-3.5 w-3.5 text-stone-400" />
              {homestay.bedrooms} PN
            </span>
            <span className="inline-flex items-center gap-1">
              <Bath className="h-3.5 w-3.5 text-stone-400" />
              {homestay.bathrooms} PT
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {homestay.amenities.slice(0, 3).map((amenity) => (
              <span
                key={amenity}
                className="rounded-md border border-stone-200/70 bg-[#faf8f5] px-2 py-0.5 text-[11px] font-medium text-stone-600"
              >
                {AMENITY_LABELS[amenity]}
              </span>
            ))}
            {homestay.amenities.length > 3 && (
              <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-500">
                +{homestay.amenities.length - 3}
              </span>
            )}
          </div>
        </div>
      </Link>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-stone-100 px-4 py-3">
        <div>
          <span className="text-base font-extrabold text-[#1f4d3a]">
            {formatVnd(homestay.pricePerNight)}
          </span>
          <span className="text-xs text-stone-400"> / đêm</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleCompare(homestay)}
            title="So sánh homestay"
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              comparing
                ? 'border-[#1f4d3a] bg-[#1f4d3a] text-white'
                : 'border-stone-200 bg-white text-stone-600 hover:border-[#1f4d3a] hover:text-[#1f4d3a]'
            }`}
          >
            <Scale className="h-3 w-3" />
            {comparing ? 'Đang so sánh' : 'So sánh'}
          </button>
          <Link
            href={href}
            className="rounded-full bg-[#1f4d3a]/10 px-3 py-1 text-xs font-semibold text-[#1f4d3a] transition-colors hover:bg-[#1f4d3a] hover:text-white"
          >
            Xem &amp; Đặt
          </Link>
        </div>
      </div>
    </div>
  );
});
