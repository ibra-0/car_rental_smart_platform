import { Link } from "react-router-dom";
import {
  Gauge,
  Users,
  Clock,
  CalendarDays,
  CheckCircle2,
  SearchX,
} from "lucide-react";
import type {
  BookingQuote,
  BookingStatus,
  Car,
  CarClass,
  RentalPeriod,
  Transmission,
} from "../types";
import { useI18n, type TranslationKey } from "../i18n";
import { money, localDate } from "../utils/rental";
import { Button } from "./ui/Button";

export function useLabelHelpers() {
  const { t } = useI18n();
  return {
    carClassLabel: (c: CarClass) => t(`class.${c}` as TranslationKey),
    transmissionLabel: (tr: Transmission) =>
      t(`transmission.${tr}` as TranslationKey),
    statusLabel: (s: BookingStatus | "available" | "inactive") =>
      t(`status.${s}` as TranslationKey),
  };
}

export function StatusBadge({
  value,
}: {
  value: BookingStatus | "available" | "inactive";
}) {
  const { statusLabel } = useLabelHelpers();
  return <span className={`status ${value}`}>{statusLabel(value)}</span>;
}

export function CarCard({ car, query = "" }: { car: Car; query?: string }) {
  const { t } = useI18n();
  const { carClassLabel, transmissionLabel } = useLabelHelpers();
  return (
    <article className="car-card">
      <Link to={`/cars/${car.id}${query}`} className="car-photo">
        <img
          src={car.imageUrl || "/images/hero.jpg"}
          alt={`${car.brand} ${car.model}`}
          loading="lazy"
        />
        <span className="car-category">{carClassLabel(car.carClass)}</span>
        {!car.isActive && (
          <span className="unavailable-tag">{t("status.inactive")}</span>
        )}
      </Link>
      <div className="car-info">
        <div className="row between">
          <h3>
            {car.brand} {car.model}
          </h3>
          <span className="year">{car.year}</span>
        </div>
        <div className="car-specs">
          <span>
            <Gauge size={15} />
            {transmissionLabel(car.transmission)}
          </span>
          <span>
            <Users size={15} />
            {t("catalog.seats", { count: car.seats })}
          </span>
          <span>
            <Clock size={15} />
            {money(car.hourlyPrice)} {t("catalog.perHour")}
          </span>
        </div>
        <div className="car-bottom">
          <div>
            <strong>{money(car.dailyPrice)}</strong>
            <span> {t("catalog.perDay")}</span>
          </div>
          <Link className="text-link" to={`/cars/${car.id}${query}`}>
            {t("catalog.viewDetails")}
          </Link>
        </div>
      </div>
    </article>
  );
}

export function CarGrid({ cars, query = "" }: { cars: Car[]; query?: string }) {
  return (
    <div className="car-grid">
      {cars.map((c) => (
        <CarCard key={c.id} car={c} query={query} />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  text,
  children,
}: {
  title?: string;
  text?: string;
  children?: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div className="empty-state">
      <SearchX size={36} />
      <h2>{title ?? t("error.emptyTitle")}</h2>
      <p>{text ?? t("error.emptyText")}</p>
      {children}
    </div>
  );
}

export function ErrorState() {
  const { t } = useI18n();
  return (
    <div className="container page">
      <EmptyState
        title={t("error.notFoundTitle")}
        text={t("error.notFoundText")}
      >
        <Button asChild>
          <Link to="/cars">{t("nav.cars")}</Link>
        </Button>
      </EmptyState>
    </div>
  );
}

export function DateRangeSelector({
  period,
  onChange,
}: {
  period: RentalPeriod;
  onChange: (p: RentalPeriod) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="date-fields">
      <label>
        {t("booking.pickupDateTime")}
        <input
          aria-label={t("booking.pickupDateTime")}
          type="datetime-local"
          min={localDate() + "T00:00"}
          value={period.start}
          onChange={(e) => onChange({ ...period, start: e.target.value })}
          required
        />
      </label>
      <label>
        {t("booking.returnDateTime")}
        <input
          aria-label={t("booking.returnDateTime")}
          type="datetime-local"
          min={period.start}
          value={period.end}
          onChange={(e) => onChange({ ...period, end: e.target.value })}
          required
        />
      </label>
    </div>
  );
}

export function QuoteSummary({
  quote,
  loading,
  error,
}: {
  quote: BookingQuote | null;
  loading?: boolean;
  error?: string;
}) {
  const { t } = useI18n();
  if (loading) {
    return (
      <div className="price-summary">
        <p>{t("booking.quoteLoading")}</p>
      </div>
    );
  }
  if (error) {
    return (
      <p className="error" role="alert">
        {error}
      </p>
    );
  }
  if (!quote) return null;
  const discountAmount = quote.subtotal - quote.totalPrice;
  return (
    <div className="price-summary">
      <div className="row between">
        <span>{t("booking.billedHours", { hours: quote.billedHours })}</span>
        <span>{money(quote.subtotal)}</span>
      </div>
      <div className="row between">
        <span>
          {quote.discountPercent > 0
            ? t("booking.discount", { percent: quote.discountPercent })
            : t("booking.subtotal")}
        </span>
        <span>
          {discountAmount > 0 ? `−${money(discountAmount)}` : money(quote.subtotal)}
        </span>
      </div>
      <div className="row between price-total">
        <strong>{t("booking.total")}</strong>
        <strong>{money(quote.totalPrice)}</strong>
      </div>
      <small>{t("booking.almatyTimezoneNote")}</small>
    </div>
  );
}

export function Benefits() {
  const { t } = useI18n();
  const items = [
    [t("benefits.1Title"), t("benefits.1Text")],
    [t("benefits.2Title"), t("benefits.2Text")],
    [t("benefits.3Title"), t("benefits.3Text")],
  ];
  return (
    <div className="benefit-strip container">
      {items.map(([title, text]) => (
        <div key={title}>
          <CheckCircle2 size={24} />
          <div>
            <strong>{title}</strong>
            <p>{text}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text: string;
}) {
  return (
    <div className="page-heading">
      <span className="eyebrow">
        <CalendarDays size={15} />
        {eyebrow}
      </span>
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}
