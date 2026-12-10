import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  DestinationSummary,
  Homestay,
  HomestaySearchQuery,
  HomestaySearchResponse,
} from '@homestay/shared-types';
import { CACHE_STORE, ICacheStore } from './cache/cache.store';

interface IndexedHomestay {
  homestay: Homestay;
  searchText: string;
  normalizedCity: string;
  amenitySet: Set<string>;
}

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
  private readonly catalogCacheKey = 'catalog:indexed_homestays';
  private readonly destinationsCacheKey = 'catalog:destinations';
  private readonly catalogTtlMs = 30_000;
  private inflightCatalogLoad: Promise<IndexedHomestay[]> | null = null;

  constructor(@Inject(CACHE_STORE) private readonly cache: ICacheStore) {}

  invalidateCache(): { cleared: boolean } {
    this.cache.clear();
    this.inflightCatalogLoad = null;
    this.logger.log('Search cache invalidated');
    return { cleared: true };
  }

  async searchHomestays(
    query: HomestaySearchQuery
  ): Promise<HomestaySearchResponse> {
    const { items: indexedCatalog, fromCache } = await this.loadCatalog();
    const needle = query.q?.trim() ? normalizeVietnamese(query.q) : null;
    const cityNeedle = query.city?.trim()
      ? normalizeVietnamese(query.city)
      : null;
    const requiredAmenities =
      query.amenities && query.amenities.length > 0 ? query.amenities : null;

    // Single-pass filtering avoids allocating intermediate arrays
    let results: Homestay[] = [];
    for (const entry of indexedCatalog) {
      const h = entry.homestay;
      if (needle && !entry.searchText.includes(needle)) continue;
      if (cityNeedle && entry.normalizedCity !== cityNeedle) continue;
      if (query.category && h.category !== query.category) continue;
      if (query.guests && query.guests > 0 && h.maxGuests < query.guests) continue;
      if (query.minPrice !== undefined && h.pricePerNight < query.minPrice) continue;
      if (query.maxPrice !== undefined && h.pricePerNight > query.maxPrice) continue;
      if (
        requiredAmenities &&
        !requiredAmenities.every((amenity) => entry.amenitySet.has(amenity))
      ) {
        continue;
      }
      results.push(h);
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
        results.sort(
          (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount
        );
        break;
      case 'popular':
      default:
        results.sort(
          (a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating
        );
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
    const cached = this.cache.get<DestinationSummary[]>(
      this.destinationsCacheKey
    );
    if (cached) {
      return cached;
    }

    const { items } = await this.loadCatalog();
    const map = new Map<string, DestinationSummary>();

    for (const { homestay: h } of items) {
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

    const destinations = Array.from(map.values()).sort(
      (a, b) => b.count - a.count
    );
    this.cache.set(this.destinationsCacheKey, destinations, this.catalogTtlMs);
    return destinations;
  }

  getDiagnostics() {
    return {
      storageDriver: this.cache.getDriverName(),
    };
  }

  private async loadCatalog(): Promise<{
    items: IndexedHomestay[];
    fromCache: boolean;
  }> {
    const cached = this.cache.get<IndexedHomestay[]>(this.catalogCacheKey);
    if (cached) {
      return { items: cached, fromCache: true };
    }

    // Coalesce concurrent cache misses to avoid thundering herd against homestay-service
    if (!this.inflightCatalogLoad) {
      this.inflightCatalogLoad = (async () => {
        const res = await fetch(`${this.homestayServiceUrl}/homestays`, {
          signal: AbortSignal.timeout(6000),
        });
        if (!res.ok) {
          throw new Error('Không thể tải danh mục homestay từ homestay-service');
        }

        const json = (await res.json()) as { data?: { items?: Homestay[] } };
        const rawItems = json?.data?.items || [];
        const indexed: IndexedHomestay[] = rawItems.map((homestay) => ({
          homestay,
          normalizedCity: normalizeVietnamese(homestay.city),
          amenitySet: new Set(homestay.amenities),
          searchText: normalizeVietnamese(
            `${homestay.title} ${homestay.subtitle} ${homestay.city} ${homestay.address} ${homestay.highlightTag} ${homestay.description}`
          ),
        }));

        this.cache.set(this.catalogCacheKey, indexed, this.catalogTtlMs);
        return indexed;
      })().finally(() => {
        this.inflightCatalogLoad = null;
      });
    }

    const items = await this.inflightCatalogLoad;
    return { items, fromCache: false };
  }

  private async fetchUnavailableHomestayIds(
    checkIn: string,
    checkOut: string
  ): Promise<Set<string> | null> {
    try {
      const url = new URL(
        '/bookings/unavailable-homestays',
        this.bookingServiceUrl
      );
      url.searchParams.set('checkIn', checkIn);
      url.searchParams.set('checkOut', checkOut);

      const res = await fetch(url.toString(), {
        signal: AbortSignal.timeout(5000),
      });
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
