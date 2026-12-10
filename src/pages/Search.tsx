import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Search as SearchIcon,
  CarFront,
  MapPin,
  Star,
  CalendarDays,
} from "lucide-react";
import type { GlobalSearchResult } from "../types";
import { searchService } from "../services/platformService";
import { useApp } from "../context/AppContext";
import { useI18n } from "../i18n";
import { formatAlmatyDateTime, money } from "../utils/rental";
import {
  CarGrid,
  EmptyState,
  PageHeading,
  StatusBadge,
} from "../components/Common";
import { Button } from "../components/ui/Button";

type SearchTab = "all" | "cars" | "locations" | "reviews" | "bookings";

export default function SearchPage() {
  const { user } = useApp();
  const { lang, t } = useI18n();
  const [params, setParams] = useSearchParams();
  const [input, setInput] = useState(params.get("q") || "");
  const [tab, setTab] = useState<SearchTab>("all");
  const [result, setResult] = useState<GlobalSearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const query = params.get("q") || "";
  const isQueryValid = query.trim().length >= 2;

  useEffect(() => {
    if (!isQueryValid) return;
    let active = true;
    searchService
      .search(query.trim(), 8)
      .then((data) => {
        if (!active) return;
        setResult(data);
        setError("");
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : t("error.generic"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, isQueryValid, t]);

  const displayedResult = isQueryValid ? result : null;
  const displayedError = isQueryValid ? error : "";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (trimmed.length >= 2) {
      setLoading(true);
      setParams({ q: trimmed });
    } else {
      setLoading(false);
      setParams({});
    }
  }

  const totalCount = displayedResult
    ? displayedResult.cars.length +
      displayedResult.locations.length +
      displayedResult.reviews.length +
      displayedResult.bookings.length
    : 0;

  return (
    <div className="container page">
      <PageHeading
        eyebrow={t("nav.search")}
        title={t("search.title")}
        text={t("search.subtitle")}
      />

      <form className="global-search-form" onSubmit={handleSubmit}>
        <label className="search-input">
          <SearchIcon size={19} />
          <input
            aria-label={t("search.title")}
            placeholder={t("search.placeholder")}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </label>
        <Button type="submit">{t("search.button")}</Button>
      </form>

      {displayedError && (
        <p className="error" role="alert">
          {displayedError}
        </p>
      )}

      {!isQueryValid && !loading && (
        <p className="muted">{t("search.prompt")}</p>
      )}

      {loading && (
        <div className="loading" role="status">
          {t("search.loading")}
        </div>
      )}

      {displayedResult && !loading && (
        <>
          <div className="tabs" role="group" aria-label={t("search.title")}>
            {(
              [
                ["all", `${t("search.tabAll")} (${totalCount})`],
                ["cars", `${t("search.tabCars")} (${displayedResult.cars.length})`],
                [
                  "locations",
                  `${t("search.tabLocations")} (${displayedResult.locations.length})`,
                ],
                [
                  "reviews",
                  `${t("search.tabReviews")} (${displayedResult.reviews.length})`,
                ],
                ...(user
                  ? [
                      [
                        "bookings",
                        `${t("search.tabBookings")} (${displayedResult.bookings.length})`,
                      ] as const,
                    ]
                  : []),
              ] as [SearchTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={tab === key ? "selected" : ""}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {totalCount === 0 ? (
            <EmptyState
              title={t("search.noResults", { query })}
              text={t("error.emptyText")}
            />
          ) : (
            <div className="search-sections">
              {(tab === "all" || tab === "cars") &&
                displayedResult.cars.length > 0 && (
                  <section className="search-group">
                    <h2 className="row">
                      <CarFront size={22} /> {t("search.tabCars")}
                    </h2>
                    <CarGrid cars={displayedResult.cars} />
                  </section>
                )}

              {(tab === "all" || tab === "locations") &&
                displayedResult.locations.length > 0 && (
                  <section className="search-group">
                    <h2 className="row">
                      <MapPin size={22} /> {t("search.tabLocations")}
                    </h2>
                    <div className="search-cards-grid">
                      {displayedResult.locations.map((loc) => (
                        <article className="form-card" key={loc.id}>
                          <h3>{loc.name}</h3>
                          <p>
                            {loc.address} · {loc.district}
                          </p>
                          <small>
                            {loc.workingHours} · {loc.phone}
                          </small>
                          <Link
                            className="text-link"
                            to={`/cars?locationId=${loc.id}`}
                          >
                            {t("search.browseAtLocation")}
                          </Link>
                        </article>
                      ))}
                    </div>
                  </section>
                )}

              {(tab === "all" || tab === "reviews") &&
                displayedResult.reviews.length > 0 && (
                  <section className="search-group">
                    <h2 className="row">
                      <Star size={22} /> {t("search.tabReviews")}
                    </h2>
                    <div className="search-cards-grid">
                      {displayedResult.reviews.map((rev) => (
                        <article className="form-card" key={rev.id}>
                          <div className="row between">
                            <strong>{rev.carTitle || `Car #${rev.carId}`}</strong>
                            <span className="rating-pill">
                              <Star size={14} /> {rev.rating}/5
                            </span>
                          </div>
                          <p>{rev.comment}</p>
                          <div className="row between">
                            <small>{rev.userName}</small>
                            <Link className="text-link" to={`/cars/${rev.carId}`}>
                              {t("search.openCar")}
                            </Link>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                )}

              {user &&
                (tab === "all" || tab === "bookings") &&
                displayedResult.bookings.length > 0 && (
                  <section className="search-group">
                    <h2 className="row">
                      <CalendarDays size={22} /> {t("search.tabBookings")}
                    </h2>
                    <div className="search-cards-grid">
                      {displayedResult.bookings.map((b) => (
                        <article className="form-card" key={b.id}>
                          <div className="row between">
                            <strong>
                              {t("booking.reservationId", { id: b.id })}
                            </strong>
                            <StatusBadge value={b.status} />
                          </div>
                          <p>
                            {b.car.brand} {b.car.model} · {money(b.totalPrice)}
                          </p>
                          <small>
                            {formatAlmatyDateTime(b.startsAt, lang)} —{" "}
                            {formatAlmatyDateTime(b.endsAt, lang)}
                          </small>
                          <Link className="text-link" to="/dashboard">
                            {t("booking.viewMyBookings")}
                          </Link>
                        </article>
                      ))}
                    </div>
                  </section>
                )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
