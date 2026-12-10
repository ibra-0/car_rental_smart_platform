import type { RecommendationRequest, RecommendationResult } from "../types";
import { toAlmatyIso } from "../utils/rental";
import { apiRequest } from "./api";
import { mapRecommendation, type RecommendationDto } from "./mappers";

export const recommendationService = {
  async recommend(
    request: RecommendationRequest,
  ): Promise<RecommendationResult[]> {
    const body: Record<string, unknown> = {
      starts_at: toAlmatyIso(request.startsAt),
      ends_at: toAlmatyIso(request.endsAt),
      daily_budget: request.dailyBudget,
    };
    if (request.preferredClass) {
      body.preferred_class = request.preferredClass;
    }
    const items = await apiRequest<RecommendationDto[]>("/recommendations", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return items.map(mapRecommendation);
  },
};
