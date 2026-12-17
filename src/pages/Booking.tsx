import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import type { Booking, BookingQuote, Car, RentalPeriod } from "../types";
import { useApp } from "../context/AppContext";
import { carService } from "../services/carService";
import { bookingService } from "../services/bookingService";
import { useI18n } from "../i18n";
import {
  defaultPeriod,
  formatAlmatyDateTime,
  money,
  validateDates,
} from "../utils/rental";
import {
  DateRangeSelector,
  ErrorState,
  PageHeading,
  QuoteSummary,
  useLabelHelpers,
} from "../components/Common";
import { Button } from "../components/ui/Button";

export default function BookingPage() {
  const { carId: rawId } = useParams();
  const [params] = useSearchParams();
  const { locations, refreshUnreadCount } = useApp();
  const { lang, t } = useI18n();
  const { transmissionLabel } = useLabelHelpers();

  const carId = Number(rawId);
  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [period, setPeriod] = useState({
    start: params.get("start") || defaultPeriod().start,
    end: params.get("end") || defaultPeriod().end,
  });
  const [locationId, setLocationId] = useState(params.get("locationId") || "");
  const [accepted, setAccepted] = useState(false);
  const [quoteResult, setQuoteResult] = useState<{
    key: string;
    quote: BookingQuote | null;
    error: string | null;
  } | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  const invalidId = !Number.isInteger(carId) || carId <= 0;
  const effectiveLocationId =
    locationId || (locations[0] ? String(locations[0].id) : "");

  useEffect(() => {
    if (invalidId) return;
    let active = true;
    carService
      .get(carId)
      .then((c) => {
        if (active) setCar(c);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [carId, invalidId]);

  const dateProblemKey = validateDates(period);
  const quoteKey = car ? `${car.id}:${period.start}:${period.end}` : "";
  const matchingQuote = quoteResult?.key === quoteKey ? quoteResult : null;
  const quoteLoading = !!car && !dateProblemKey && !matchingQuote;

  useEffect(() => {
    if (!car || dateProblemKey) return;
    let active = true;
    const key = `${car.id}:${period.start}:${period.end}`;
    bookingService
      .quote(car.id, period)
      .then((q) => {
        if (!active) return;
        setQuoteResult({ key, quote: q, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setQuoteResult({
          key,
          quote: null,
          error: err instanceof Error ? err.message : null,
        });
      });
    return () => {
      active = false;
    };
  }, [car, period, dateProblemKey]);

  const effectiveQuote = dateProblemKey ? null : (matchingQuote?.quote ?? null);
  const effectiveQuoteError = dateProblemKey
    ? t(dateProblemKey)
    : matchingQuote && !matchingQuote.quote
      ? (matchingQuote.error ?? t("error.generic"))
      : "";
  const quoteReady = !quoteLoading && !!effectiveQuote && !effectiveQuoteError;

  function handlePeriodChange(nextPeriod: RentalPeriod) {
    setQuoteResult(null);
    setPeriod(nextPeriod);
  }

  if (loading && !invalidId) {
    return (
      <div className="container page loading" role="status">
        {t("app.loading")}
      </div>
    );
  }
  if (invalidId || notFound || !car) return <ErrorState />;

  if (confirmed) {
    return (
      <div className="container page confirmation">
        <CheckCircle2 size={56} />
        <span className="eyebrow">{t("booking.confirmedEyebrow")}</span>
        <h1>{t("booking.confirmedTitle")}</h1>
        <p>
          {t("booking.confirmedText", { car: `${car.brand} ${car.model}` })}
        </p>
        <div className="notice">
          {t("booking.reservationId", { id: confirmed.id })} ·{" "}
          {formatAlmatyDateTime(confirmed.startsAt, lang)} —{" "}
          {formatAlmatyDateTime(confirmed.endsAt, lang)} ·{" "}
          <strong>{money(confirmed.totalPrice)}</strong>
        </div>
        <Button asChild>
          <Link to="/dashboard">{t("booking.viewMyBookings")}</Link>
        </Button>
      </div>
    );
  }

  const selectedLocation = locations.find(
    (l) => String(l.id) === effectiveLocationId,
  );

  return (
    <div className="container page">
      <PageHeading
        eyebrow={t("booking.eyebrow")}
        title={t("booking.title")}
        text={t("booking.text")}
      />
      <div className="checkout-layout">
        <form
          className="form-card"
          onSubmit={async (e) => {
            e.preventDefault();
            if (dateProblemKey) {
              setError(t(dateProblemKey));
              return;
            }
            if (!quoteReady) return;
            if (!accepted) {
              setError(t("error.acceptTerms"));
              return;
            }
            setError("");
            setSubmitting(true);
            try {
              const created = await bookingService.create(
                car.id,
                period,
                effectiveLocationId ? Number(effectiveLocationId) : undefined,
              );
              setConfirmed(created);
              void refreshUnreadCount();
            } catch (err) {
              setError(err instanceof Error ? err.message : t("error.generic"));
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <h2>{t("booking.periodTitle")}</h2>
          <DateRangeSelector period={period} onChange={handlePeriodChange} />
          {locations.length > 0 && (
            <div className="form-grid">
              <label>
                {t("booking.pickupLocation")}
                <select
                  value={effectiveLocationId}
                  onChange={(e) => setLocationId(e.target.value)}
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={String(loc.id)}>
                      {loc.name} ({loc.district})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("booking.returnLocation")}
                <input
                  value={selectedLocation?.name || t("app.locationLabel")}
                  readOnly
                />
                <small>{t("booking.returnSameNote")}</small>
              </label>
            </div>
          )}
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              required
            />
            <span>{t("booking.termsAgree")}</span>
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={submitting || !quoteReady}>
            {submitting ? t("booking.submitting") : t("booking.confirmCta")}
          </Button>
        </form>
        <aside className="summary-card">
          <img
            src={car.imageUrl || "/images/hero.jpg"}
            alt={`${car.brand} ${car.model}`}
          />
          <div>
            <span className="eyebrow">{t("booking.chosenDrive")}</span>
            <h2>
              {car.brand} {car.model}
            </h2>
            <p>
              {car.year} · {transmissionLabel(car.transmission)} ·{" "}
              {t("catalog.seats", { count: car.seats })}
            </p>
            <QuoteSummary
              quote={effectiveQuote}
              loading={quoteLoading}
              error={effectiveQuoteError}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
