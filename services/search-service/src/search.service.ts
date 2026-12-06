import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  DestinationSummary,
  Homestay,
  HomestaySearchQuery,
  HomestaySearchResponse,
} from '@homestay/shared-types';
import { CACHE_STORE, ICacheStore } from './cache/cache.store';

function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);
  private readonly homestayServiceUrl =
    process.env.HOMESTAY_SERVICE_URL || 'http://localhost:4002';
  private readonly bookingServiceUrl =
    process.env.BOOKING_SERVICE_URL || 'http://localhost:4004';
  private readonly catalogCacheKey = 'catalog:all_homestays';
  private readonly catalogTtlMs = 30_000;

  constructor(@Inject(CACHE_STORE) private readonly cache: ICacheStore) {}

  invalidateCache(): { cleared: boolean } {
    this.cache.clear();
    this.logger.log('Search cache invalidated');
    return { cleared: true };
  }

  async searchHomestays(
    query: HomestaySearchQuery
  ): Promise<HomestaySearchResponse> {
    const { items: catalog, fromCache } = await this.loadCatalog();
    let results = [...catalog];

    // 1. Keyword search (accent-insensitive across title, subtitle, city, address, tag)
    if (query.q && query.q.trim()) {
      const needle = normalizeVietnamese(query.q);
      results = results.filter((h) => {
        const haystack = normalizeVietnamese(
          `${h.title} ${h.subtitle} ${h.city} ${h.address} ${h.highlightTag} ${h.description}`
        );
        return haystack.includes(needle);
      });
    }

    // 2. City filter
    if (query.city && query.city.trim()) {
      const cityNeedle = normalizeVietnamese(query.city);
      results = results.filter(
        (h) => normalizeVietnamese(h.city) === cityNeedle
      );
    }

    // 3. Category filter
    if (query.category) {
      results = results.filter((h) => h.category === query.category);
    }

    // 4. Guests capacity filter
    if (query.guests && query.guests > 0) {
      results = results.filter((h) => h.maxGuests >= query.guests!);
    }

    // 5. Price range filter
    if (query.minPrice !== undefined) {
      results = results.filter((h) => h.pricePerNight >= query.minPrice!);
    }
    if (query.maxPrice !== undefined) {
      results = results.filter((h) => h.pricePerNight <= query.maxPrice!);
    }

    // 6. Amenities filter (must match all selected amenities)
    if (query.amenities && query.amenities.length > 0) {
      results = results.filter((h) =>
        query.amenities!.every((amenity) => h.amenities.includes(amenity))
      );
    }

    // 7. Date availability filter via Booking Service
    let availabilityChecked = false;
    if (query.checkIn && query.checkOut && query.checkOut > query.checkIn) {
      const unavailableIds = await this.fetchUnavailableHomestayIds(
        query.checkIn,
        query.checkOut
      );
      if (unavailableIds !== null) {
        availabilityChecked = true;
        results = results.filter((h) => !unavailableIds.has(h.id));
      }
    }

    // 8. Sorting
    switch (query.sortBy) {
      case 'price_asc':
        results.sort((a, b) => a.pricePerNight - b.pricePerNight);
        break;
      case 'price_desc':
        results.sort((a, b) => b.pricePerNight - a.pricePerNight);
        break;
      case 'rating':
        results.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      case 'popular':
      default:
        results.sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating);
        break;
    }

    return {
      items: results,
      total: results.length,
      appliedFilters: query,
      fromCache,
      availabilityChecked,
    };
  }

  async getDestinations(): Promise<DestinationSummary[]> {
    const { items } = await this.loadCatalog();
    const map = new Map<string, DestinationSummary>();

    for (const h of items) {
      const existing = map.get(h.city);
      if (!existing) {
        map.set(h.city, {
          city: h.city,
          count: 1,
          minPrice: h.pricePerNight,
        });
      } else {
        existing.count += 1;
        existing.minPrice = Math.min(existing.minPrice, h.pricePerNight);
      }
    }

    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }

  getDiagnostics() {
    return {
      storageDriver: this.cache.getDriverName(),
    };
  }

  private async loadCatalog(): Promise<{ items: Homestay[]; fromCache: boolean }> {
    const cached = this.cache.get<Homestay[]>(this.catalogCacheKey);
    if (cached) {
      return { items: cached, fromCache: true };
    }

    const res = await fetch(`${this.homestayServiceUrl}/homestays`);
    if (!res.ok) {
      throw new Error('Không thể tải danh mục homestay từ homestay-service');
    }

    const json = (await res.json()) as { data?: { items?: Homestay[] } };
    const items = json?.data?.items || [];
    this.cache.set(this.catalogCacheKey, items, this.catalogTtlMs);
    return { items, fromCache: false };
  }

  private async fetchUnavailableHomestayIds(
    checkIn: string,
    checkOut: string
  ): Promise<Set<string> | null> {
    try {
      const url = new URL('/bookings/unavailable-homestays', this.bookingServiceUrl);
      url.searchParams.set('checkIn', checkIn);
      url.searchParams.set('checkOut', checkOut);

      const res = await fetch(url.toString());
      if (!res.ok) return null;

      const json = (await res.json()) as {
        data?: { unavailableHomestayIds?: string[] };
      };
      return new Set(json?.data?.unavailableHomestayIds || []);
    } catch {
      this.logger.warn(
        'Booking service unavailable during date availability filter; returning unfiltered dates'
      );
      return null;
    }
  }
}
