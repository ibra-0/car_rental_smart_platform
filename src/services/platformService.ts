import type {
  GlobalSearchResult,
  LocationInput,
  LocationItem,
  NotificationItem,
  Review,
} from "../types";
import { apiRequest } from "./api";
import {
  mapLocation,
  mapNotification,
  mapReview,
  mapSearch,
  toLocationPayload,
  type LocationDto,
  type NotificationDto,
  type ReviewDto,
  type SearchDto,
} from "./mappers";

interface NotificationsResponse {
  items: NotificationDto[];
  unread_count: number;
}

interface ReviewsResponse {
  items: ReviewDto[];
  average_rating: number | null;
  total: number;
}

export const locationService = {
  async list(): Promise<LocationItem[]> {
    const items = await apiRequest<LocationDto[]>("/locations");
    return items.map(mapLocation);
  },

  async adminList(): Promise<LocationItem[]> {
    const items = await apiRequest<LocationDto[]>("/admin/locations");
    return items.map(mapLocation);
  },

  async create(input: LocationInput): Promise<LocationItem> {
    return mapLocation(
      await apiRequest<LocationDto>("/admin/locations", {
        method: "POST",
        body: JSON.stringify(toLocationPayload(input)),
      }),
    );
  },

  async update(
    id: number,
    input: Partial<LocationInput>,
  ): Promise<LocationItem> {
    const payload: Record<string, unknown> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.address !== undefined) payload.address = input.address.trim();
    if (input.district !== undefined) payload.district = input.district.trim();
    if (input.workingHours !== undefined)
      payload.working_hours = input.workingHours.trim();
    if (input.phone !== undefined) payload.phone = input.phone.trim() || null;
    if (input.isActive !== undefined) payload.is_active = input.isActive;
    return mapLocation(
      await apiRequest<LocationDto>(`/admin/locations/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    );
  },

  async remove(id: number): Promise<void> {
    await apiRequest<void>(`/admin/locations/${id}`, { method: "DELETE" });
  },
};

export const reviewService = {
  async listForCar(carId: number): Promise<{
    items: Review[];
    averageRating: number | null;
    total: number;
  }> {
    const data = await apiRequest<ReviewsResponse>(`/cars/${carId}/reviews`);
    return {
      items: data.items.map(mapReview),
      averageRating: data.average_rating,
      total: data.total,
    };
  },

  async create(carId: number, rating: number, comment: string): Promise<Review> {
    return mapReview(
      await apiRequest<ReviewDto>(`/cars/${carId}/reviews`, {
        method: "POST",
        body: JSON.stringify({ rating, comment: comment.trim() }),
      }),
    );
  },

  async adminRemove(reviewId: number): Promise<void> {
    await apiRequest<void>(`/admin/reviews/${reviewId}`, { method: "DELETE" });
  },
};

export const notificationService = {
  async list(): Promise<{ items: NotificationItem[]; unreadCount: number }> {
    const data = await apiRequest<NotificationsResponse>("/notifications");
    return {
      items: data.items.map(mapNotification),
      unreadCount: data.unread_count,
    };
  },

  async markRead(id: number): Promise<NotificationItem> {
    return mapNotification(
      await apiRequest<NotificationDto>(`/notifications/${id}/read`, {
        method: "PATCH",
      }),
    );
  },

  async markAllRead(): Promise<void> {
    await apiRequest<void>("/notifications/read-all", { method: "POST" });
  },
};

export const searchService = {
  async search(query: string, limit = 6): Promise<GlobalSearchResult> {
    const params = new URLSearchParams({
      q: query.trim(),
      limit: String(limit),
    });
    return mapSearch(await apiRequest<SearchDto>(`/search?${params}`));
  },
};
