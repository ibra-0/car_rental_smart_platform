import type { Filters } from "../types";

/** The URL is the single source of truth for shareable catalog state. */
export function parseCatalogFilters(params: URLSearchParams): Filters {
  const price = Number(params.get("maxPrice") ?? 100000);
  const category = (params.get("category") || "").toLowerCase();
  return {
    query: params.get("query") || "",
    brand: params.get("brand") || "",
    category: ["economy", "comfort", "suv"].includes(category) ? category : "",
    maxPrice:
      Number.isFinite(price) && price >= 10000 && price <= 100000
        ? price
        : 100000,
    sort: ["price_asc", "price_desc"].includes(params.get("sort") || "")
      ? params.get("sort")!
      : "price_asc",
    start: params.get("start") || undefined,
    end: params.get("end") || undefined,
    locationId: params.get("locationId") || undefined,
  };
}

export function updateCatalogParam(
  params: URLSearchParams,
  key: keyof Filters,
  value: Filters[keyof Filters],
) {
  const next = new URLSearchParams(params);
  if (
    value === "" ||
    value === undefined ||
    (key === "sort" && value === "price_asc") ||
    (key === "maxPrice" && value === 100000)
  ) {
    next.delete(key);
  } else {
    next.set(key, String(value));
  }
  return next;
}

export function clearRentalDates(params: URLSearchParams) {
  const next = new URLSearchParams(params);
  for (const key of ["start", "end", "term"]) next.delete(key);
  return next;
}
