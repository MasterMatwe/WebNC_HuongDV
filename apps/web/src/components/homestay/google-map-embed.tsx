'use client';

import { useState } from 'react';
import { ExternalLink, Layers, MapPin, Navigation } from 'lucide-react';
import { HomestayCoordinates } from '@homestay/shared-types';

interface GoogleMapEmbedProps {
  title: string;
  address: string;
  city?: string;
  location?: HomestayCoordinates;
  heightClass?: string;
  zoom?: number;
  showHeader?: boolean;
}

export function buildGoogleMapsQuery(params: {
  address: string;
  city?: string;
  location?: HomestayCoordinates;
}): string {
  if (
    params.location &&
    Number.isFinite(params.location.lat) &&
    Number.isFinite(params.location.lng)
  ) {
    return `${params.location.lat},${params.location.lng}`;
  }
  const parts = [params.address.trim(), params.city?.trim(), 'Việt Nam'].filter(
    Boolean
  );
  return parts.join(', ');
}

export function GoogleMapEmbed({
  title,
  address,
  city,
  location,
  heightClass = 'h-80',
  zoom = 15,
  showHeader = true,
}: GoogleMapEmbedProps) {
  const [mapType, setMapType] = useState<'m' | 'k'>('m');

  const query = buildGoogleMapsQuery({ address, city, location });
  const encodedQuery = encodeURIComponent(query);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const embedSrc = apiKey
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(
        apiKey
      )}&q=${encodedQuery}&zoom=${zoom}&maptype=${
        mapType === 'k' ? 'satellite' : 'roadmap'
      }&language=vi`
    : `https://maps.google.com/maps?q=${encodedQuery}&t=${mapType}&z=${zoom}&hl=vi&ie=UTF8&iwloc=&output=embed`;

  const openMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodedQuery}`;

  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white">
      {showHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 bg-[#faf8f5] px-4 py-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-bold text-stone-900">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#d96b43]" />
              <span className="truncate">{title}</span>
            </p>
            <p className="mt-0.5 truncate text-[11px] text-stone-500">
              {address}
              {location
                ? ` (${location.lat.toFixed(4)}, ${location.lng.toFixed(4)})`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMapType((prev) => (prev === 'm' ? 'k' : 'm'))}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:border-[#1f4d3a] hover:text-[#1f4d3a] cursor-pointer"
            >
              <Layers className="h-3 w-3" />
              {mapType === 'm' ? 'Vệ tinh' : 'Bản đồ'}
            </button>

            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-[#1f4d3a] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#173b2c]"
            >
              <Navigation className="h-3 w-3" />
              Chỉ đường
            </a>

            <a
              href={openMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-50"
            >
              <ExternalLink className="h-3 w-3" />
              Google Maps
            </a>
          </div>
        </div>
      )}

      <div className={`relative w-full bg-stone-100 ${heightClass}`}>
        <iframe
          key={`${embedSrc}`}
          title={`Bản đồ vị trí ${title}`}
          src={embedSrc}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          className="h-full w-full border-0"
        />
      </div>
    </div>
  );
}
