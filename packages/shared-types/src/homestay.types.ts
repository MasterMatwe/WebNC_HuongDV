export type HomestayCategory =
  | 'villa'
  | 'cabin'
  | 'bungalow'
  | 'apartment'
  | 'farmstay'
  | 'house';

export type AmenityKey =
  | 'wifi'
  | 'pool'
  | 'kitchen'
  | 'ac'
  | 'parking'
  | 'bbq'
  | 'mountain_view'
  | 'sea_view'
  | 'pet_friendly'
  | 'workspace';

export interface HomestayCoordinates {
  lat: number;
  lng: number;
}

export interface Homestay {
  id: string;
  slug: string;
  hostId: string;
  hostName: string;
  title: string;
  subtitle: string;
  description: string;
  city: string;
  address: string;
  location?: HomestayCoordinates;
  category: HomestayCategory;
  pricePerNight: number; // VND
  cleaningFee: number; // VND
  maxGuests: number;
  bedrooms: number;
  bathrooms: number;
  amenities: AmenityKey[];
  rating: number;
  reviewCount: number;
  highlightTag: string;
  coverGradient: string;
  coverImageUrl?: string;
  images?: string[];
  houseRules: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HomestaySearchQuery {
  q?: string;
  city?: string;
  category?: HomestayCategory;
  checkIn?: string; // YYYY-MM-DD
  checkOut?: string; // YYYY-MM-DD
  guests?: number;
  minPrice?: number;
  maxPrice?: number;
  amenities?: AmenityKey[];
  sortBy?: 'popular' | 'price_asc' | 'price_desc' | 'rating';
}

export interface HomestaySearchResponse {
  items: Homestay[];
  total: number;
  appliedFilters: HomestaySearchQuery;
  fromCache: boolean;
  availabilityChecked: boolean;
}

export interface DestinationSummary {
  city: string;
  count: number;
  minPrice: number;
}

/** Utility types shared across Frontend & Microservices */
export type HomestayCardSummary = Pick<
  Homestay,
  | 'id'
  | 'title'
  | 'city'
  | 'pricePerNight'
  | 'rating'
  | 'maxGuests'
  | 'coverGradient'
  | 'coverImageUrl'
>;

export type HomestayUpdatePatch = Partial<
  Omit<Homestay, 'id' | 'hostId' | 'createdAt'>
>;

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
