import type {
  AdminStats,
  Booking,
  BookingQuote,
  BookingStatus,
  Car,
  CarClass,
  CarInput,
  GlobalSearchResult,
  LocationInput,
  LocationItem,
  NotificationItem,
  PageResult,
  RecommendationRequest,
  RecommendationResult,
  Review,
  Role,
  Transmission,
  User,
} from "../types";

export interface UserDto {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  created_at: string;
}

export interface CarDto {
  id: number;
  brand: string;
  model: string;
  year: number;
  car_class: CarClass;
  transmission: Transmission;
  seats: number;
  description: string;
  image_url: string;
  hourly_price: number;
  daily_price: number;
  is_active: boolean;
}

export interface LocationDto {
  id: number;
  name: string;
  address: string;
  district: string;
  working_hours: string;
  phone: string | null;
  is_active: boolean;
}

export interface QuoteDto {
  car_id: number;
  starts_at: string;
  ends_at: string;
  billed_hours: number;
  hourly_price: number;
  daily_price: number;
  subtotal: number;
  discount_percent: number;
  total_price: number;
  currency: string;
}

export interface BookingDto extends QuoteDto {
  id: number;
  user_id: number;
  location_id?: number | null;
  status: BookingStatus;
  created_at: string;
  car: CarDto;
  location?: LocationDto | null;
  user?: { id: number; name: string; email: string };
}

export interface TripFiltersDto {
  starts_at: string;
  ends_at: string;
  preferred_class: CarClass;
  daily_budget: number | null;
  location_id: number | null;
}

// The extraction endpoint returns wall times in Almaty, independent of browser timezone.
export function mapTripFilters(
  dto: TripFiltersDto,
  dailyBudget: number,
): RecommendationRequest {
  return {
    start: dto.starts_at.slice(0, 16),
    end: dto.ends_at.slice(0, 16),
    dailyBudget: dto.daily_budget ?? dailyBudget,
    preferredClass: dto.preferred_class,
    locationId: dto.location_id?.toString() ?? "",
  };
}

export interface RecommendationDto {
  car: CarDto;
  quote: QuoteDto;
  reasons: string[];
}

export interface ReviewDto {
  id: number;
  user_id: number;
  user_name?: string;
  user?: { name: string };
  car_id: number;
  booking_id?: number | null;
  rating: number;
  comment: string;
  created_at: string;
  car_title?: string;
}

export interface NotificationDto {
  id: number;
  user_id: number;
  booking_id?: number | null;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface SearchDto {
  query: string;
  cars: CarDto[];
  locations: LocationDto[];
  reviews: ReviewDto[];
  bookings: BookingDto[];
}

export interface AdminStatsDto {
  total_cars: number;
  active_cars: number;
  pending_bookings: number;
  bookings_by_status: Record<BookingStatus, number>;
  completed_rental_value: number;
  currency: string;
}

export interface PageDto<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

const seededDemoImageUrl =
  "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=1200";

const seededDemoImages: Record<string, string> = {
  "hyundai accent": "/images/fleet/accent.jpg",
  "kia rio": "/images/fleet/rio.jpg",
  "chevrolet cobalt": "/images/fleet/cobalt.jpg",
  "volkswagen polo": "/images/fleet/polo.jpg",
  "toyota camry": "/images/fleet/camry.jpg",
  "hyundai sonata": "/images/fleet/sonata.jpg",
  "kia k5": "/images/fleet/kia-k5.jpg",
  "skoda octavia": "/images/fleet/octavia.jpg",
  "toyota rav4": "/images/fleet/rav4.jpg",
  "hyundai tucson": "/images/fleet/tucson.jpg",
  "kia sportage": "/images/fleet/sportage.jpg",
  "nissan x-trail": "/images/fleet/x-trail.jpg",
};

function mapCarImage(brand: string, model: string, imageUrl: string) {
  if (imageUrl !== seededDemoImageUrl) return imageUrl;
  const key = `${brand} ${model}`.trim().toLowerCase();
  return seededDemoImages[key] ?? imageUrl;
}

export const mapUser = (dto: UserDto): User => ({
  id: dto.id,
  name: dto.name,
  email: dto.email,
  phone: dto.phone ?? null,
  role: dto.role,
  createdAt: dto.created_at,
});

export const mapCar = (dto: CarDto): Car => ({
  id: dto.id,
  brand: dto.brand,
  model: dto.model,
  year: dto.year,
  carClass: dto.car_class,
  transmission: dto.transmission,
  seats: dto.seats,
  description: dto.description,
  imageUrl: dto.image_url,
  displayImageUrl: mapCarImage(dto.brand, dto.model, dto.image_url),
  hourlyPrice: dto.hourly_price,
  dailyPrice: dto.daily_price,
  isActive: dto.is_active,
});

export const toCarPayload = (input: CarInput) => ({
  brand: input.brand.trim(),
  model: input.model.trim(),
  year: input.year,
  car_class: input.carClass,
  transmission: input.transmission,
  seats: input.seats,
  description: input.description.trim(),
  image_url: input.imageUrl.trim(),
  hourly_price: input.hourlyPrice,
  daily_price: input.dailyPrice,
  is_active: input.isActive,
});

export const mapLocation = (dto: LocationDto): LocationItem => ({
  id: dto.id,
  name: dto.name,
  address: dto.address,
  district: dto.district,
  workingHours: dto.working_hours,
  phone: dto.phone ?? "",
  isActive: dto.is_active,
});

export const toLocationPayload = (input: LocationInput) => ({
  name: input.name.trim(),
  address: input.address.trim(),
  district: input.district.trim(),
  working_hours: input.workingHours.trim(),
  phone: input.phone.trim() || null,
  is_active: input.isActive,
});

export const mapQuote = (dto: QuoteDto): BookingQuote => ({
  carId: dto.car_id,
  startsAt: dto.starts_at,
  endsAt: dto.ends_at,
  billedHours: dto.billed_hours,
  hourlyPrice: dto.hourly_price,
  dailyPrice: dto.daily_price,
  subtotal: dto.subtotal,
  discountPercent: dto.discount_percent,
  totalPrice: dto.total_price,
  currency: dto.currency,
});

export const mapBooking = (dto: BookingDto): Booking => ({
  ...mapQuote(dto),
  id: dto.id,
  userId: dto.user_id,
  locationId: dto.location_id ?? null,
  status: dto.status,
  createdAt: dto.created_at,
  car: mapCar(dto.car),
  location: dto.location ? mapLocation(dto.location) : null,
  user: dto.user,
});

export const mapRecommendation = (
  dto: RecommendationDto,
): RecommendationResult => ({
  car: mapCar(dto.car),
  quote: mapQuote(dto.quote),
  reasons: dto.reasons,
});

export const mapReview = (dto: ReviewDto): Review => ({
  id: dto.id,
  userId: dto.user_id,
  userName: dto.user_name ?? dto.user?.name ?? "Customer",
  carId: dto.car_id,
  bookingId: dto.booking_id ?? null,
  rating: dto.rating,
  comment: dto.comment,
  createdAt: dto.created_at,
  carTitle: dto.car_title,
});

export const mapNotification = (dto: NotificationDto): NotificationItem => ({
  id: dto.id,
  userId: dto.user_id,
  bookingId: dto.booking_id ?? null,
  title: dto.title,
  message: dto.message,
  isRead: dto.is_read,
  createdAt: dto.created_at,
});

export const mapSearch = (dto: SearchDto): GlobalSearchResult => ({
  query: dto.query,
  cars: dto.cars.map(mapCar),
  locations: dto.locations.map(mapLocation),
  reviews: dto.reviews.map(mapReview),
  bookings: dto.bookings.map(mapBooking),
});

export const mapAdminStats = (dto: AdminStatsDto): AdminStats => ({
  totalCars: dto.total_cars,
  activeCars: dto.active_cars,
  pendingBookings: dto.pending_bookings,
  bookingsByStatus: dto.bookings_by_status,
  completedRentalValue: dto.completed_rental_value,
  currency: dto.currency,
});

export function mapPage<TDto, TModel>(
  dto: PageDto<TDto>,
  mapper: (item: TDto) => TModel,
): PageResult<TModel> {
  return {
    items: dto.items.map(mapper),
    total: dto.total,
    limit: dto.limit,
    offset: dto.offset,
  };
}
