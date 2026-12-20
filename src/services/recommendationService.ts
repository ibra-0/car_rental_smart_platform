import type { RecommendationRequest, RecommendationResult } from "../types";
import { toAlmatyIso } from "../utils/rental";
import { apiRequest } from "./api";
import {
  mapRecommendation,
  mapTripFilters,
  type TripFiltersDto,
  type RecommendationDto,
} from "./mappers";

export const recommendationService = {
  async extract(
    text: string,
    dailyBudget: number,
  ): Promise<RecommendationRequest> {
    const filters = await apiRequest<TripFiltersDto>(
      "/recommendations/extract",
      {
        method: "POST",
        body: JSON.stringify({ text }),
      },
    );
    return mapTripFilters(filters, dailyBudget);
  },

  async recommend(
    request: RecommendationRequest,
  ): Promise<RecommendationResult[]> {
    const items = await apiRequest<RecommendationDto[]>("/recommendations", {
      method: "POST",
      body: JSON.stringify({
        starts_at: toAlmatyIso(request.start),
        ends_at: toAlmatyIso(request.end),
        daily_budget: request.dailyBudget,
        preferred_class: request.preferredClass,
      }),
    });
    return items.map(mapRecommendation);
  },
};
