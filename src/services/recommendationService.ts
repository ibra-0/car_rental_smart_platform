import type { RecommendationRequest, RecommendationResult } from "../types";
import { toAlmatyIso } from "../utils/rental";
import { apiRequest } from "./api";
import { mapRecommendation, type RecommendationDto } from "./mappers";

export const recommendationService = {
  async recommend(
    request: RecommendationRequest,
  ): Promise<RecommendationResult[]> {
    const items = await apiRequest<RecommendationDto[]>("/recommendations", {
      method: "POST",
      body: JSON.stringify({
        starts_at: toAlmatyIso(request.startsAt),
        ends_at: toAlmatyIso(request.endsAt),
        daily_budget: request.dailyBudget,
        preferred_class: request.preferredClass,
      }),
    });
    return items.map(mapRecommendation);
  },
};
