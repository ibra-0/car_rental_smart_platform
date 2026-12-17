import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { Car, Filters, PageResult } from "../types";
import { carService } from "../services/carService";
import { useI18n } from "../i18n";
import { CarGrid, EmptyState, PageHeading } from "../components/Common";
import { Button } from "../components/ui/Button";
import { money, validateDates } from "../utils/rental";
import {
  parseCatalogFilters,
  updateCatalogParam,
  clearRentalDates,
} from "../utils/catalogFilters";

export default function Catalog() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const [mobile, setMobile] = useState(false);
  const [brands, setBrands] = useState<string[]>([]);
  const [result, setResult] = useState<{
    params: URLSearchParams;
    page: PageResult<Car> | null;
  }>();

  const filters = parseCatalogFilters(params);
  const dateErrorKey =
    filters.start || filters.end
      ? validateDates({ start: filters.start ?? "", end: filters.end ?? "" })
      : "";

  useEffect(() => {
    let active = true;
    carService
      .list({}, 100, 0)
      .then((page) => {
        if (!active) return;
        setBrands([...new Set(page.items.map((c) => c.brand))].sort());
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (dateErrorKey) return;
    let active = true;
    carService
      .list(parseCatalogFilters(params))
      .then((page) => {
        if (active) setResult({ params, page });
      })
      .catch(() => {
        if (active) setResult({ params, page: null });
      });
    return () => {
      active = false;
    };
  }, [params, dateErrorKey]);

  const page = result?.params === params ? result.page : undefined;

  function update<K extends keyof Filters>(key: K, value: Filters[K]) {
    setParams((current) => updateCatalogParam(current, key, value), {
      replace: true,
    });
  }

  const periodQuery = new URLSearchParams();
  for (const key of ["start", "end", "locationId", "term"]) {
    const value = params.get(key);
    if (value) periodQuery.set(key, value);
  }
  const query = periodQuery.size ? "?" + periodQuery : "";

  return (
    <div className="container page">
      <PageHeading
        eyebrow={t("catalog.eyebrow")}
        title={t("catalog.title")}
        text={t("catalog.text")}
      />
      <div className="catalog-toolbar">
        <label className="search-input">
          <Search size={19} />
          <input
            aria-label={t("catalog.searchAria")}
            placeholder={t("catalog.searchPlaceholder")}
            value={filters.query}
            onChange={(e) => update("query", e.target.value)}
          />
        </label>
        <Button
          variant="outline"
          className="filter-toggle"
          aria-controls="catalog-filters"
          aria-expanded={mobile}
          onClick={() => setMobile(!mobile)}
        >
          <SlidersHorizontal size={17} /> {t("catalog.filters")}
        </Button>
        <label className="sort-label">
          {t("catalog.sortBy")}
          <select
            aria-label={t("catalog.sortAria")}
            value={filters.sort}
            onChange={(e) => update("sort", e.target.value)}
          >
            <option value="price_asc">{t("catalog.sortPriceAsc")}</option>
            <option value="price_desc">{t("catalog.sortPriceDesc")}</option>
          </select>
        </label>
      </div>
      {(filters.start || filters.end) && (
        <div className="notice">
          {t("catalog.yourTrip")}: {params.get("start")?.replace("T", " ")} —{" "}
          {params.get("end")?.replace("T", " ")}{" "}
          <button
            className="text-link"
            onClick={() => {
              setParams((current) => clearRentalDates(current), {
                replace: true,
              });
            }}
          >
            {t("catalog.clearDates")}
          </button>
        </div>
      )}
      <div className="catalog-layout">
        <aside
          id="catalog-filters"
          className={mobile ? "filter-panel show" : "filter-panel"}
        >
          <div className="row between">
            <h3>{t("catalog.refine")}</h3>
            <button
              className="icon-button filter-toggle"
              onClick={() => setMobile(false)}
              aria-label={t("catalog.closeFilters")}
            >
              <X size={18} />
            </button>
          </div>
          <label>
            {t("catalog.brand")}
            <select
              value={filters.brand}
              onChange={(e) => update("brand", e.target.value)}
            >
              <option value="">{t("catalog.allBrands")}</option>
              {brands.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("catalog.vehicleClass")}
            <select
              value={filters.category}
              onChange={(e) => update("category", e.target.value)}
            >
              <option value="">{t("catalog.allClasses")}</option>
              <option value="economy">{t("class.economy")}</option>
              <option value="comfort">{t("class.comfort")}</option>
              <option value="suv">{t("class.suv")}</option>
            </select>
          </label>
          <label>
            {t("catalog.dailyBudget")}{" "}
            <span className="range-value">
              {t("catalog.upTo", { price: money(filters.maxPrice) })}
            </span>
            <input
              type="range"
              min="10000"
              max="100000"
              step="1000"
              value={filters.maxPrice}
              onChange={(e) => update("maxPrice", +e.target.value)}
            />
          </label>
          <Button variant="outline" onClick={() => setParams({})}>
            {t("catalog.resetFilters")}
          </Button>
          <div className="filter-note">
            {t("catalog.longerStay")}
            <p>{t("catalog.longerStayNote")}</p>
          </div>
        </aside>
        <div>
          {dateErrorKey || page === null ? (
            <p role="alert" className="error">
              {t(dateErrorKey || "error.catalog")}
            </p>
          ) : !page ? (
            <div className="loading" role="status">
              {t("app.loading")}
            </div>
          ) : (
            <>
              <div className="results-line">
                <span>{t("catalog.resultsCount", { count: page.total })}</span>
                <span>{t("catalog.pricesPerDay")}</span>
              </div>
              {page.items.length ? (
                <CarGrid cars={page.items} query={query} />
              ) : (
                <EmptyState />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
