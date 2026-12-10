import type { Car, CarInput, Filters, PageResult } from "../types";
import { toAlmatyIso } from "../utils/rental";
import { apiRequest } from "./api";
import {
  mapCar,
  mapPage,
  toCarPayload,
  type CarDto,
  type PageDto,
} from "./mappers";

export const carService = {
  async list(
    filters?: Partial<Filters>,
    limit = 100,
    offset = 0,
  ): Promise<PageResult<Car>> {
    const query = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    if (filters?.query?.trim()) query.set("q", filters.query.trim());
    if (filters?.brand) query.set("brand", filters.brand);
    if (filters?.category) query.set("car_class", filters.category);
    if (filters?.maxPrice && filters.maxPrice < 100000) {
      query.set("max_price", String(filters.maxPrice));
    }
    if (filters?.sort === "price_asc" || filters?.sort === "price_desc") {
      query.set("sort", filters.sort);
    }
    if (filters?.start && filters?.end) {
      query.set("starts_at", toAlmatyIso(filters.start));
      query.set("ends_at", toAlmatyIso(filters.end));
    }
    const dto = await apiRequest<PageDto<CarDto>>(`/cars?${query}`);
    return mapPage(dto, mapCar);
  },

  async get(id: number): Promise<Car> {
    return mapCar(await apiRequest<CarDto>(`/cars/${id}`));
  },

  async adminList(limit = 100, offset = 0): Promise<PageResult<Car>> {
    const query = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    const dto = await apiRequest<PageDto<CarDto>>(`/admin/cars?${query}`);
    return mapPage(dto, mapCar);
  },

  async create(input: CarInput): Promise<Car> {
    return mapCar(
      await apiRequest<CarDto>("/admin/cars", {
        method: "POST",
        body: JSON.stringify(toCarPayload(input)),
      }),
    );
  },

  async update(id: number, input: Partial<CarInput>): Promise<Car> {
    const payload: Record<string, unknown> = {};
    if (input.brand !== undefined) payload.brand = input.brand.trim();
    if (input.model !== undefined) payload.model = input.model.trim();
    if (input.year !== undefined) payload.year = input.year;
    if (input.carClass !== undefined) payload.car_class = input.carClass;
    if (input.transmission !== undefined)
      payload.transmission = input.transmission;
    if (input.seats !== undefined) payload.seats = input.seats;
    if (input.description !== undefined)
      payload.description = input.description.trim();
    if (input.imageUrl !== undefined) payload.image_url = input.imageUrl.trim();
    if (input.hourlyPrice !== undefined)
      payload.hourly_price = input.hourlyPrice;
    if (input.dailyPrice !== undefined) payload.daily_price = input.dailyPrice;
    if (input.isActive !== undefined) payload.is_active = input.isActive;

    return mapCar(
      await apiRequest<CarDto>(`/admin/cars/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    );
  },

  async remove(id: number): Promise<void> {
    await apiRequest<void>(`/admin/cars/${id}`, { method: "DELETE" });
  },
};
