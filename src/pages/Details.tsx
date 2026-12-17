import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  Users,
  Gauge,
  Clock,
  ShieldCheck,
  ChevronLeft,
  Star,
} from "lucide-react";
import type { Car, Review } from "../types";
import { useApp } from "../context/AppContext";
import { carService } from "../services/carService";
import { reviewService } from "../services/platformService";
import { useI18n } from "../i18n";
import { formatAlmatyDateTime, money } from "../utils/rental";
import { useRentalQuote } from "./useRentalQuote";
import {
  CarGrid,
  DateRangeSelector,
  ErrorState,
  QuoteSummary,
  StatusBadge,
  useLabelHelpers,
} from "../components/Common";
import { Button } from "../components/ui/Button";

export default function Details() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useApp();
  const { lang, t } = useI18n();
  const { carClassLabel, transmissionLabel } = useLabelHelpers();

  const carId = Number(id);
  const [car, setCar] = useState<Car | null>(null);
  const [related, setRelated] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const { period, setPeriod, summary } = useRentalQuote(car?.id, params);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [avgRating, setAvgRating] = useState<number | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [reviewNotice, setReviewNotice] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const invalidId = !Number.isInteger(carId) || carId <= 0;

  useEffect(() => {
    if (invalidId) return;
    let active = true;
    Promise.all([
      carService.get(carId),
      carService.list({}, 6, 0).catch(() => ({ items: [] as Car[] })),
      reviewService
        .listForCar(carId)
        .catch(() => ({ items: [] as Review[], averageRating: null, total: 0 })),
    ])
      .then(([foundCar, allCars, reviewData]) => {
        if (!active) return;
        setCar(foundCar);
        setNotFound(false);
        setRelated(allCars.items.filter((c) => c.id !== foundCar.id).slice(0, 3));
        setReviews(reviewData.items);
        setAvgRating(reviewData.averageRating);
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

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!car || !comment.trim()) return;
    setReviewError("");
    setReviewNotice("");
    setSubmittingReview(true);
    try {
      const created = await reviewService.create(car.id, rating, comment);
      const next = [created, ...reviews];
      setReviews(next);
      setAvgRating(
        Math.round(
          (next.reduce((sum, r) => sum + r.rating, 0) / next.length) * 10,
        ) / 10,
      );
      setComment("");
      setRating(5);
      setReviewNotice(t("reviews.submitted"));
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : t("error.generic"));
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading && !invalidId) {
    return (
      <div className="container page loading" role="status">
        {t("app.loading")}
      </div>
    );
  }
  if (invalidId || notFound || !car) return <ErrorState />;

  const query = new URLSearchParams({
    start: period.start,
    end: period.end,
  });
  if (params.get("locationId")) {
    query.set("locationId", params.get("locationId")!);
  }

  const bookingPath = `/booking/${car.id}?${query}`;
  const bookLabel = t(user ? "details.bookThisCar" : "details.signInToBook");

  return (
    <div className="container page">
      <Link className="back-link" to="/cars">
        <ChevronLeft size={16} /> {t("details.back")}
      </Link>
      <div className="detail-heading">
        <div>
          <span className="eyebrow">
            {t("details.collectionYear", {
              category: carClassLabel(car.carClass),
              year: car.year,
            })}
          </span>
          <h1>
            {car.brand} {car.model}
          </h1>
        </div>
        {summary.quote && <StatusBadge value="available" />}
      </div>
      <div className="detail-layout">
        <div>
          <div className="gallery-main">
            <img
              src={car.displayImageUrl}
              alt={`${car.brand} ${car.model}`}
            />
            <span>{t("details.referencePhoto")}</span>
          </div>
          <h2>{t("details.aboutHeading")}</h2>
          <p className="description">{car.description}</p>
          <div className="detail-specs">
            <div>
              <Gauge />
              <span>
                {t("details.transmission")}
                <strong>{transmissionLabel(car.transmission)}</strong>
              </span>
            </div>
            <div>
              <Users />
              <span>
                {t("details.capacity")}
                <strong>{t("details.passengers", { count: car.seats })}</strong>
              </span>
            </div>
            <div>
              <Clock />
              <span>
                {t("details.hourlyRate")}
                <strong>{money(car.hourlyPrice)}</strong>
              </span>
            </div>
          </div>
          <div className="conditions">
            <ShieldCheck />
            <div>
              <h3>{t("details.conditionsTitle")}</h3>
              <p>{t("details.conditionsText")}</p>
            </div>
          </div>

          <section className="reviews-section">
            <div className="row between">
              <h2>{t("reviews.title")}</h2>
              {avgRating !== null && (
                <span className="rating-pill">
                  <Star size={16} />
                  {t("reviews.average", {
                    rating: avgRating.toFixed(1),
                    count: reviews.length,
                  })}
                </span>
              )}
            </div>
            {user ? (
              <form className="form-card review-form" onSubmit={handleReviewSubmit}>
                <h3>{t("reviews.writeTitle")}</h3>
                <label>
                  {t("reviews.ratingLabel")}
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} / 5
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("reviews.commentLabel")}
                  <textarea
                    required
                    minLength={3}
                    rows={3}
                    placeholder={t("reviews.commentPlaceholder")}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </label>
                {reviewError && (
                  <p className="error" role="alert">
                    {reviewError}
                  </p>
                )}
                {reviewNotice && (
                  <div className="notice" role="status">
                    {reviewNotice}
                  </div>
                )}
                <Button type="submit" disabled={submittingReview}>
                  {t("reviews.submit")}
                </Button>
              </form>
            ) : (
              <p className="muted">
                {t("reviews.signInPrompt")}{" "}
                <Link className="text-link" to={`/login?next=/cars/${car.id}`}>
                  {t("nav.signIn")}
                </Link>
              </p>
            )}
            {reviews.length ? (
              <div className="reviews-list">
                {reviews.map((r) => (
                  <article className="review-card" key={r.id}>
                    <div className="row between">
                      <strong>{r.userName}</strong>
                      <span className="rating-pill">
                        <Star size={14} /> {r.rating}/5
                      </span>
                    </div>
                    <p>{r.comment}</p>
                    <small>{formatAlmatyDateTime(r.createdAt, lang)}</small>
                  </article>
                ))}
              </div>
            ) : (
              <p className="muted">{t("reviews.none")}</p>
            )}
          </section>
        </div>
        <aside className="booking-panel">
          <div className="row between">
            <div>
              <strong className="daily-price">{money(car.dailyPrice)}</strong>
              <span> {t("catalog.perDay")}</span>
            </div>
            <span className="discount-badge">{t("details.monthlyBadge")}</span>
          </div>
          <p>{t("details.panelSubtitle")}</p>
          <DateRangeSelector period={period} onChange={setPeriod} />
          <QuoteSummary {...summary} />
          {summary.quote ? (
            <Button asChild>
              <Link to={user ? bookingPath : `/login?next=${encodeURIComponent(bookingPath)}`}>
                {bookLabel}
              </Link>
            </Button>
          ) : (
            <Button disabled>{bookLabel}</Button>
          )}
          <small>{t("details.pricingNote")}</small>
        </aside>
      </div>
      {related.length > 0 && (
        <section className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">{t("details.alsoLikeEyebrow")}</span>
              <h2>{t("details.alsoLikeTitle")}</h2>
            </div>
          </div>
          <CarGrid cars={related} query={`?${query}`} />
        </section>
      )}
    </div>
  );
}
