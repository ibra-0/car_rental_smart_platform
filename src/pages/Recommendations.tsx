import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import type { RecommendationResult, RecommendationRequest } from "../types";
import { useApp } from "../context/AppContext";
import { ApiError } from "../services/api";
import { TripPrompt } from "../components/TripPrompt";
import { recommendationService } from "../services/recommendationService";
import { useI18n, type TranslationKey } from "../i18n";
import {
  formatAlmatyDateTime,
  money,
  toAlmatyIso,
  validateDates,
} from "../utils/rental";
import { CarCard, EmptyState, PageHeading } from "../components/Common";

const reasonKeys = new Map<string, TranslationKey>([
  ["Within daily budget", "finder.withinBudget"],
  ["Available for the selected dates", "finder.available"],
  ["Matches preferred class", "finder.matchesClass"],
  ["Long-term rental discount applied", "finder.discountApplied"],
]);

function promptError(error: unknown): TranslationKey {
  if (error instanceof ApiError) {
    if (error.status === 429) return "finder.busy";
    if (error.status === 422) {
      return error.message === "Unknown pickup point"
        ? "finder.unknownPoint"
        : "finder.clarifyDates";
    }
  }
  return "finder.unavailable";
}

export default function Recommendations() {
  const { t } = useI18n();
  const { locations } = useApp();
  const [matches, setMatches] = useState<{
    filters: RecommendationRequest;
    results: RecommendationResult[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<TranslationKey | null>(null);
  const revision = useRef(0);

  function resetResults() {
    revision.current++;
    setMatches(null);
    setError(null);
    setLoading(false);
  }

  async function search(text: string) {
    resetResults();
    const submitted = revision.current;
    setLoading(true);
    try {
      const filters = await recommendationService.extract(text);
      if (submitted !== revision.current) return;
      const dateError = validateDates(filters);
      if (dateError) {
        setError(dateError);
        return;
      }
      if (
        filters.locationId &&
        !locations.some((loc) => String(loc.id) === filters.locationId)
      ) {
        setError("finder.unknownPoint");
        return;
      }
      const results = await recommendationService.recommend(filters);
      if (submitted === revision.current) setMatches({ filters, results });
    } catch (err) {
      if (submitted === revision.current) setError(promptError(err));
    } finally {
      if (submitted === revision.current) setLoading(false);
    }
  }

  return (
    <div className="container page">
      <div className="finder-intro">
        <PageHeading
          eyebrow={t("finder.eyebrow")}
          title={t("finder.title")}
          text={t("finder.text")}
        />
        <TripPrompt
          searching={loading}
          error={error}
          onSearch={search}
          onEdit={resetResults}
        />
      </div>
      {matches && <Shortlist {...matches} />}
    </div>
  );
}

function Shortlist({
  filters,
  results,
}: {
  filters: RecommendationRequest;
  results: RecommendationResult[];
}) {
  const { t, lang } = useI18n();
  const { locations } = useApp();
  const shortlist = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    shortlist.current?.focus({ preventScroll: true });
    shortlist.current?.scrollIntoView({ block: "start" });
  }, []);

  const { start, end, locationId, dailyBudget, preferredClass } = filters;
  const query = new URLSearchParams({ start, end });
  if (locationId) query.set("locationId", locationId);
  const pickup = locations.find((loc) => String(loc.id) === locationId);
  return (
    <section
      className="section finder-results"
      aria-labelledby="finder-results-title"
    >
      <div className="section-heading">
        <div>
          <span className="eyebrow">{t("finder.resultsEyebrow")}</span>
          <h2 id="finder-results-title" ref={shortlist} tabIndex={-1}>
            {t("finder.resultsTitle", { count: results.length })}
          </h2>
          <p>
            {[
              pickup?.name,
              formatAlmatyDateTime(toAlmatyIso(start), lang) +
                " – " +
                formatAlmatyDateTime(toAlmatyIso(end), lang),
              t(`class.${preferredClass}`),
              dailyBudget && t("finder.limit", { price: money(dailyBudget) }),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </div>
      {results.length ? (
        <div className="car-grid">
          {results.map((r) => (
            <div className="recommendation-card" key={r.car.id}>
              <CarCard car={r.car} query={`?${query}`} />
              <div className="match-reasons">
                <strong>
                  {t("finder.quotedTotal", {
                    price: money(r.quote.totalPrice),
                  })}
                </strong>
                <span className="muted">{t("finder.whyItFits")}</span>
                {r.reasons.map((reason) => {
                  const key = reasonKeys.get(reason);
                  return (
                    <span key={reason}>
                      <Check size={15} />
                      {key ? t(key) : reason}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title={t("finder.noMatchesTitle")}
          text={t("finder.noMatchesText")}
        />
      )}
    </section>
  );
}
