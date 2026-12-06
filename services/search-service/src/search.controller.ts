import { Controller, Get, Inject, Post, Query } from '@nestjs/common';
import {
  AmenityKey,
  HomestayCategory,
  HomestaySearchQuery,
} from '@homestay/shared-types';
import { SearchService } from './search.service';

@Controller('search')
export class SearchController {
  constructor(
    @Inject(SearchService) private readonly searchService: SearchService
  ) {}

  @Get('homestays')
  async search(
    @Query('q') q?: string,
    @Query('city') city?: string,
    @Query('category') category?: HomestayCategory,
    @Query('checkIn') checkIn?: string,
    @Query('checkOut') checkOut?: string,
    @Query('guests') guests?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('amenities') amenities?: string,
    @Query('sortBy') sortBy?: HomestaySearchQuery['sortBy']
  ) {
    const parsedQuery: HomestaySearchQuery = {
      q: q?.trim() || undefined,
      city: city?.trim() || undefined,
      category: category || undefined,
      checkIn: checkIn?.trim() || undefined,
      checkOut: checkOut?.trim() || undefined,
      guests: guests ? Number(guests) : undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      amenities: amenities
        ? (amenities
            .split(',')
            .map((a) => a.trim())
            .filter(Boolean) as AmenityKey[])
        : undefined,
      sortBy: sortBy || 'popular',
    };

    const data = await this.searchService.searchHomestays(parsedQuery);
    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('destinations')
  async destinations() {
    const items = await this.searchService.getDestinations();
    return {
      success: true,
      data: { destinations: items },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post('invalidate-cache')
  invalidateCache() {
    const result = this.searchService.invalidateCache();
    return {
      success: true,
      data: result,
      meta: { timestamp: new Date().toISOString() },
    };
  }
}
