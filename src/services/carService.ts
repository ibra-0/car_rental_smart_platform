import type { Car, Filters } from "../types";
import { initialCars } from "../data/cars";
import { overlaps } from "../utils/rental";
import { bookingService, readStore } from "./bookingService";

export const fleetStorageKey = "driverent-cars-v2";

export function referencePhotosFor(
  vehicle: Pick<Car, "brand" | "model" | "year">,
): Car[] {
  return initialCars.filter(
    (car) =>
      car.brand.localeCompare(vehicle.brand.trim(), undefined, {
        sensitivity: "base",
      }) === 0 &&
      car.model.localeCompare(vehicle.model.trim(), undefined, {
        sensitivity: "base",
      }) === 0 &&
      car.year === vehicle.year,
  );
}

export function loadFleet(): Car[] {
  const current = readStore<Car[] | null>(fleetStorageKey, null);
  if (current) return current;

  const previous = readStore<Car[] | null>("driverent-cars-v1", null);
  if (!previous) return initialCars;

  // Refresh the original catalog while keeping local prices and availability.
  const refreshed = previous.map((stored) => {
    const seed = initialCars.find((car) => car.id === stored.id);
    const sameModel =
      seed?.brand === stored.brand &&
      (seed.model === stored.model ||
        (stored.id === "5" && stored.model === "Land Cruiser"));
    return seed && sameModel
      ? {
          ...seed,
          dailyPrice: stored.dailyPrice,
          monthlyDiscount: stored.monthlyDiscount,
          available: stored.available,
        }
      : stored;
  });
  // Original IDs 1–12 stay deleted if removed through demo administration.
  const added = initialCars.filter((car) => Number(car.id) > 12);
  const next = [...refreshed, ...added];
  localStorage.setItem(fleetStorageKey, JSON.stringify(next));
  return next;
}
export function filterCars(cars: Car[], f: Filters) {
  const result = cars.filter(
    (c) =>
      (c.brand + " " + c.model).toLowerCase().includes(f.query.toLowerCase()) &&
      (!f.brand || c.brand === f.brand) &&
      (!f.category || c.category === f.category) &&
      c.dailyPrice <= f.maxPrice &&
      (!f.transmission || c.transmission === f.transmission) &&
      (!f.fuel || c.fuel === f.fuel) &&
      (!f.availability || c.available === (f.availability === "available")) &&
      (!(f.start && f.end) ||
        !bookingService
          .list()
          .some(
            (b) =>
              b.carId === c.id &&
              b.status !== "Cancelled" &&
              overlaps({ start: f.start!, end: f.end! }, b),
          )),
  );
  return f.sort === "price-asc"
    ? result.sort((a, b) => a.dailyPrice - b.dailyPrice)
    : f.sort === "price-desc"
      ? result.sort((a, b) => b.dailyPrice - a.dailyPrice)
      : result;
}
export const carService = {
  list: (cars: Car[]) => cars,
  get: (cars: Car[], id: string) => cars.find((c) => c.id === id),
};
