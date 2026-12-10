import type {
  AdminStats,
  Booking,
  BookingQuote,
  BookingStatus,
  PageResult,
  RentalPeriod,
} from "../types";
import { toAlmatyIso } from "../utils/rental";
import { apiRequest } from "./api";
import {
  mapAdminStats,
  mapBooking,
  mapPage,
  mapQuote,
  type AdminStatsDto,
  type BookingDto,
  type PageDto,
  type QuoteDto,
} from "./mappers";

export const bookingService = {
  async quote(carId: number, period: RentalPeriod): Promise<BookingQuote> {
    const dto = await apiRequest<QuoteDto>("/bookings/quote", {
      method: "POST",
      body: JSON.stringify({
        car_id: carId,
        starts_at: toAlmatyIso(period.start),
        ends_at: toAlmatyIso(period.end),
      }),
    });
    return mapQuote(dto);
  },

  async create(
    carId: number,
    period: RentalPeriod,
    locationId?: number,
  ): Promise<Booking> {
    const body: Record<string, unknown> = {
      car_id: carId,
      starts_at: toAlmatyIso(period.start),
      ends_at: toAlmatyIso(period.end),
    };
    if (locationId) body.location_id = locationId;
    const dto = await apiRequest<BookingDto>("/bookings", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return mapBooking(dto);
  },

  async list(limit = 50, offset = 0): Promise<PageResult<Booking>> {
    const query = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    const dto = await apiRequest<PageDto<BookingDto>>(`/bookings?${query}`);
    return mapPage(dto, mapBooking);
  },

  async cancel(bookingId: number): Promise<Booking> {
    return mapBooking(
      await apiRequest<BookingDto>(`/bookings/${bookingId}/cancel`, {
        method: "POST",
      }),
    );
  },

  async adminList(
    status?: BookingStatus | "",
    limit = 100,
    offset = 0,
  ): Promise<PageResult<Booking>> {
    const query = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    if (status) query.set("status", status);
    const dto = await apiRequest<PageDto<BookingDto>>(
      `/admin/bookings?${query}`,
    );
    return mapPage(dto, mapBooking);
  },

  async adminChangeStatus(
    bookingId: number,
    status: BookingStatus,
  ): Promise<Booking> {
    return mapBooking(
      await apiRequest<BookingDto>(`/admin/bookings/${bookingId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    );
  },

  async adminStats(): Promise<AdminStats> {
    return mapAdminStats(await apiRequest<AdminStatsDto>("/admin/stats"));
  },
};
