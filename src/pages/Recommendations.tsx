import { useRef, useState } from "react";
import { Sparkles, Check, Compass } from "lucide-react";
import type { CarClass, RecommendationResult, RentalPeriod } from "../types";
import { recommendationService } from "../services/recommendationService";
import { useI18n, type TranslationKey } from "../i18n";
import { defaultPeriod, money, validateDates } from "../utils/rental";
import {
  CarCard,
  DateRangeSelector,
  EmptyState,
  PageHeading,
} from "../components/Common";
import { Button } from "../components/ui/Button";

const reasonKeys = new Map<string, TranslationKey>([
  ["Within daily budget", "finder.withinBudget"],
  ["Available for the selected dates", "finder.available"],
  ["Matches preferred class", "finder.matchesClass"],
  ["Long-term rental discount applied", "finder.discountApplied"],
]);

export default function Recommendations() {
  const { t } = useI18n();
  const [period, setPeriod] = useState<RentalPeriod>(defaultPeriod);
  const [dailyBudget, setDailyBudget] = useState(35000);
  const [preferredClass, setPreferredClass] = useState<CarClass>("comfort");
  const [results, setResults] = useState<RecommendationResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const revision = useRef(0);

  function resetResults() {
    revision.current++;
    setResults(null);
    setError("");
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    resetResults();
    const submitted = revision.current;
    const dateErrorKey = validateDates(period);
    if (dateErrorKey) {
      setError(t(dateErrorKey));
      return;
    }
    setLoading(true);
    try {
      const items = await recommendationService.recommend({
        startsAt: period.start,
        endsAt: period.end,
        dailyBudget,
        preferredClass,
      });
      if (revision.current === submitted) setResults(items);
    } catch (err) {
      if (revision.current !== submitted) return;
      setError(err instanceof Error ? err.message : t("error.generic"));
    } finally {
      if (revision.current === submitted) setLoading(false);
    }
  }

  const periodQuery = `?${new URLSearchParams({ start: period.start, end: period.end })}`;

  return (
    <div className="container page">
      <PageHeading
        eyebrow={t("finder.eyebrow")}
        title={t("finder.title")}
        text={t("finder.text")}
      />
      <div className="finder-layout">
        <form className="form-card" onSubmit={handleSubmit} onChange={resetResults}>
          <div className="row">
            <Sparkles className="accent" />
            <h2>{t("finder.formTitle")}</h2>
          </div>
          <DateRangeSelector period={period} onChange={setPeriod} />
          <div className="form-grid">
            <label>
              {t("finder.dailyBudget")}
              <input
                type="number"
                min="1000"
                max="1000000"
                step="1000"
                required
                value={dailyBudget}
                onChange={(e) => setDailyBudget(+e.target.value)}
              />
            </label>
            <label>
              {t("finder.preferredClass")}
              <select
                value={preferredClass}
                onChange={(e) =>
                  setPreferredClass(e.target.value as CarClass)
                }
              >
                <option value="economy">{t("class.economy")}</option>
                <option value="comfort">{t("class.comfort")}</option>
                <option value="suv">{t("class.suv")}</option>
              </select>
            </label>
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={loading}>
            <Sparkles size={18} />{" "}
            {loading ? t("finder.searching") : t("finder.submit")}
          </Button>
        </form>
        <aside className="finder-explainer">
          <div className="compass-symbol">
            <Compass size={88} strokeWidth={1} />
          </div>
          <h2>
            {t("finder.explainerTitle1")}
            <br />
            {t("finder.explainerTitle2")}
          </h2>
          <p>{t("finder.explainerText1")}</p>
          <p>{t("finder.explainerText2")}</p>
        </aside>
      </div>
      {results !== null && (
        <section className="section" aria-live="polite">
          <div className="section-heading">
            <div>
              <span className="eyebrow">{t("finder.resultsEyebrow")}</span>
              <h2>{t("finder.resultsTitle", { count: results.length })}</h2>
            </div>
          </div>
          {results.length ? (
            <div className="car-grid">
              {results.map((r) => (
                <div className="recommendation-card" key={r.car.id}>
                  <CarCard car={r.car} query={periodQuery} />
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
