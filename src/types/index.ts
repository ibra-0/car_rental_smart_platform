export type Role = "user" | "admin";
export type CarClass = "economy" | "comfort" | "suv";
export type Transmission = "automatic" | "manual";
export type BookingStatus =
  | "pending"
  | "confirmed"
  | "rejected"
  | "cancelled"
  | "completed";

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  createdAt: string;
}

export interface Car {
  id: number;
  brand: string;
  model: string;
  year: number;
  carClass: CarClass;
  transmission: Transmission;
  seats: number;
  description: string;
  imageUrl: string;
  hourlyPrice: number;
  dailyPrice: number;
  isActive: boolean;
}

export interface CarInput {
  brand: string;
  model: string;
  year: number;
  carClass: CarClass;
  transmission: Transmission;
  seats: number;
  description: string;
  imageUrl: string;
  hourlyPrice: number;
  dailyPrice: number;
  isActive: boolean;
}

export interface LocationItem {
  id: number;
  name: string;
  address: string;
  district: string;
  workingHours: string;
  phone: string;
  isActive: boolean;
}

export interface LocationInput {
  name: string;
  address: string;
  district: string;
  workingHours: string;
  phone: string;
  isActive: boolean;
}

export interface RentalPeriod {
  start: string;
  end: string;
}

export interface BookingQuote {
  carId: number;
  startsAt: string;
  endsAt: string;
  billedHours: number;
  hourlyPrice: number;
  dailyPrice: number;
  subtotal: number;
  discountPercent: number;
  totalPrice: number;
  currency: string;
}

export interface Booking {
  id: number;
  userId: number;
  carId: number;
  locationId?: number | null;
  startsAt: string;
  endsAt: string;
  status: BookingStatus;
  billedHours: number;
  hourlyPrice: number;
  dailyPrice: number;
  subtotal: number;
  discountPercent: number;
  totalPrice: number;
  currency: string;
  createdAt: string;
  car: Car;
  location?: LocationItem | null;
  user?: Pick<User, "id" | "name" | "email">;
}

export interface RecommendationRequest {
  startsAt: string;
  endsAt: string;
  dailyBudget: number;
  preferredClass: CarClass | "";
}

export interface RecommendationResult {
  car: Car;
  quote: BookingQuote;
  reasons: string[];
}

export interface Review {
  id: number;
  userId: number;
  userName: string;
  carId: number;
  bookingId?: number | null;
  rating: number;
  comment: string;
  createdAt: string;
  carTitle?: string;
}

export interface NotificationItem {
  id: number;
  userId: number;
  bookingId?: number | null;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface GlobalSearchResult {
  query: string;
  cars: Car[];
  locations: LocationItem[];
  reviews: Review[];
  bookings: Booking[];
}

export interface AdminStats {
  totalCars: number;
  activeCars: number;
  pendingBookings: number;
  bookingsByStatus: Record<BookingStatus, number>;
  completedRentalValue: number;
  currency: string;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface Filters {
  query: string;
  brand: string;
  category: string;
  maxPrice: number;
  sort: string;
  start?: string;
  end?: string;
  locationId?: string;
}
