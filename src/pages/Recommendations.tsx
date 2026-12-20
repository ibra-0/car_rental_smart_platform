import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, Check } from "lucide-react";
import type {
  CarClass,
  RecommendationResult,
  RecommendationRequest,
} from "../types";
import { useApp } from "../context/AppContext";
import { ApiError } from "../services/api";
import { TripPrompt } from "../components/TripPrompt";
import { recommendationService } from "../services/recommendationService";
import { useI18n, type TranslationKey } from "../i18n";
import {
  defaultPeriod,
  formatAlmatyDateTime,
  money,
  toAlmatyIso,
  validateDates,
} from "../utils/rental";
import {
  CarCard,
  DateRangeSelector,
  EmptyState,
  PageHeading,
} from "../components/Common";
import { Button } from "../components/ui/Button";

const DEFAULT_BUDGET = 35000;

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
  const { t, lang } = useI18n();
  const { locations } = useApp();
  const [filters, setFilters] = useState<RecommendationRequest>(() => ({
    ...defaultPeriod(),
    dailyBudget: DEFAULT_BUDGET,
    preferredClass: "comfort",
    locationId: "",
  }));
  const [results, setResults] = useState<RecommendationResult[] | null>(null);
  const [loading, setLoading] = useState<"ai" | "manual" | null>(null);
  const [error, setError] = useState<TranslationKey | null>(null);
  const [aiError, setAiError] = useState<TranslationKey | null>(null);
  const revision = useRef(0);
  const shortlist = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (results) {
      shortlist.current?.focus({ preventScroll: true });
      shortlist.current?.scrollIntoView({ block: "start" });
    }
  }, [results]);

  function resetResults() {
    revision.current++;
    setResults(null);
    setError(null);
    setAiError(null);
    setLoading(null);
  }

  function update(changes: Partial<RecommendationRequest>) {
    resetResults();
    setFilters({ ...filters, ...changes });
  }

  async function search(text?: string) {
    resetResults();
    const submitted = revision.current;
    setLoading(text ? "ai" : "manual");
    let request = filters;
    let extracting = Boolean(text);
    try {
      if (text) {
        request = await recommendationService.extract(
          text,
          filters.dailyBudget || DEFAULT_BUDGET,
        );
        if (submitted !== revision.current) return;
        if (
          request.locationId &&
          !locations.some((loc) => String(loc.id) === request.locationId)
        ) {
          setAiError("finder.unknownPoint");
          return;
        }
        extracting = false;
        setFilters(request);
      }
      const dateError = validateDates(request);
      if (dateError) {
        setError(dateError);
        return;
      }
      const items = await recommendationService.recommend(request);
      if (submitted === revision.current) setResults(items);
    } catch (err) {
      if (submitted !== revision.current) return;
      if (extracting) setAiError(promptError(err));
      else if (text) setAiError("error.generic");
      else setError("error.generic");
    } finally {
      if (submitted === revision.current) setLoading(null);
    }
  }

  const { start, end, locationId, dailyBudget, preferredClass } = filters;
  const query = new URLSearchParams({ start, end });
  if (locationId) query.set("locationId", locationId);
  const pickup = locations.find((loc) => String(loc.id) === locationId);

  return (
    <div className="container page">
      <PageHeading
        eyebrow={t("finder.eyebrow")}
        title={t("finder.title")}
        text={t("finder.text")}
      />
      <div className="finder-layout">
        <TripPrompt
          searching={loading === "ai"}
          error={aiError}
          onSearch={search}
          onEdit={resetResults}
        />
        <form
          className="form-card"
          onSubmit={(event) => {
            event.preventDefault();
            void search();
          }}
        >
          <div className="row">
            <SlidersHorizontal size={22} aria-hidden />
            <h2>{t("finder.formTitle")}</h2>
          </div>
          <DateRangeSelector period={{ start, end }} onChange={update} />
          <div className="form-grid">
            <label>
              {t("finder.dailyBudget")}
              <input
                type="number"
                min="1"
                max="1000000"
                step="1"
                required
                value={dailyBudget}
                onChange={(e) => update({ dailyBudget: +e.target.value })}
              />
            </label>
            <label>
              {t("finder.preferredClass")}
              <select
                value={preferredClass}
                onChange={(e) =>
                  update({ preferredClass: e.target.value as CarClass })
                }
              >
                <option value="economy">{t("class.economy")}</option>
                <option value="comfort">{t("class.comfort")}</option>
                <option value="suv">{t("class.suv")}</option>
              </select>
            </label>
          </div>
          <label>
            {t("booking.pickupLocation")}
            <select
              value={locationId}
              onChange={(e) => update({ locationId: e.target.value })}
            >
              <option value="">{t("finder.chooseLater")}</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </label>
          {error && (
            <p className="error" role="alert">
              {t(error)}
            </p>
          )}
          <Button type="submit" variant="dark" disabled={loading === "manual"}>
            {loading === "manual" ? t("finder.searching") : t("finder.submit")}
          </Button>
        </form>
      </div>
      {results !== null && (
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
                  t("finder.limit", { price: money(dailyBudget) }),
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
      )}
    </div>
  );
}
