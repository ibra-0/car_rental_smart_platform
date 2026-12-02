import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { initialCars } from "../data/cars";
import {
  fleetStorageKey,
  loadFleet,
  referencePhotosFor,
} from "../services/carService";
import { recommend } from "../services/recommendationService";
import type { Car } from "../types";

const originalFleet = [
  ["Toyota", "Camry", 25000],
  ["BMW", "5 Series", 55000],
  ["Hyundai", "Tucson", 32000],
  ["Toyota", "Corolla", 18000],
  ["Toyota", "Land Cruiser 300", 65000],
  ["Hyundai", "Elantra", 22000],
  ["Kia", "K5", 27000],
  ["Kia", "Sportage", 30000],
  ["Mercedes-Benz", "E-Class", 60000],
  ["Lexus", "ES", 48000],
  ["Volkswagen", "Polo", 16000],
  ["Chevrolet", "Cobalt", 14000],
];

describe("Kazakhstan demo fleet", () => {
  it("offers only licensed photos for the selected model and year", () => {
    expect(
      referencePhotosFor({
        brand: "  skoda ",
        model: " OCTAVIA ",
        year: 2021,
      })[0]?.model,
    ).toBe("Octavia");
    expect(
      referencePhotosFor({ brand: "Toyota", model: "Camry", year: 2010 }),
    ).toEqual([]);
    expect(
      referencePhotosFor({ brand: "Toyota", model: "Tucson", year: 2021 }),
    ).toEqual([]);
  });
  it("keeps existing booking references and daily rates stable", () => {
    originalFleet.forEach(([brand, model, dailyPrice], index) => {
      expect(
        initialCars.find((car) => car.id === String(index + 1)),
      ).toMatchObject({
        brand,
        model,
        dailyPrice,
      });
    });
  });

  it("covers all four rental classes without duplicate vehicles or photos", () => {
    expect(initialCars).toHaveLength(24);
    expect(new Set(initialCars.map((car) => car.id)).size).toBe(24);
    expect(
      new Set(initialCars.map((car) => `${car.brand} ${car.model}`)).size,
    ).toBe(24);
    expect(new Set(initialCars.map((car) => car.images[0])).size).toBe(24);
    expect(
      Object.fromEntries(
        ["Economy", "Comfort", "SUV", "Premium"].map((category) => [
          category,
          initialCars.filter((car) => car.category === category).length,
        ]),
      ),
    ).toEqual({ Economy: 6, Comfort: 6, SUV: 8, Premium: 4 });
  });

  it("ships each vehicle photo locally with a public attribution", () => {
    const credits = readFileSync(
      new URL("../../public/photo-credits.html", import.meta.url),
      "utf8",
    );
    for (const car of initialCars) {
      expect(car.images).toHaveLength(1);
      const photo = car.images[0];
      expect(photo).toMatch(/^\/images\/fleet\/[a-z0-9-]+\.jpg$/);
      const bytes = readFileSync(
        new URL(`../../public${photo}`, import.meta.url),
      );
      expect([...bytes.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
      expect(credits).toContain(photo);
    }
  });

  it("offers seven-seat family choices within a total trip budget", () => {
    const matches = recommend(initialCars, {
      budget: 130000,
      budgetType: "total",
      days: 3,
      passengers: 7,
      category: "SUV",
      transmission: "Automatic",
      purpose: "Family travel",
    });
    expect(matches.map(({ car }) => car.model).sort()).toEqual([
      "Santa Fe",
      "Sorento",
    ]);
  });
});

describe("saved fleet upgrade", () => {
  let values: Map<string, string>;
  beforeEach(() => {
    values = new Map();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("starts with the full catalog in a new browser", () => {
    expect(loadFleet()).toEqual(initialCars);
  });

  it("refreshes old photos, adds new models and retains local rates and availability", () => {
    const legacy = initialCars.slice(0, 12).map((car) => ({
      ...car,
      model: car.id === "5" ? "Land Cruiser" : car.model,
      images: ["/images/camry.jpg", "/images/interior.jpg"],
    }));
    legacy[0].dailyPrice = 31000;
    legacy[0].available = false;
    const custom: Car = {
      ...initialCars[0],
      id: "custom-vehicle",
      model: "Custom sedan",
    };
    legacy.push(custom);
    const bookings = JSON.stringify([{ id: "existing-booking", carId: "1" }]);
    values.set("driverent-cars-v1", JSON.stringify(legacy));
    values.set("driverent-bookings-v1", bookings);

    const result = loadFleet();
    expect(result).toHaveLength(25);
    expect(result.find((car) => car.id === "1")).toMatchObject({
      dailyPrice: 31000,
      available: false,
      images: initialCars[0].images,
    });
    expect(result.find((car) => car.id === "5")?.model).toBe(
      "Land Cruiser 300",
    );
    expect(result.find((car) => car.id === custom.id)).toEqual(custom);
    expect(values.get("driverent-bookings-v1")).toBe(bookings);
    expect(JSON.parse(values.get(fleetStorageKey)!)).toEqual(result);
  });

  it("preserves deletions and renamed local vehicles during the upgrade", () => {
    const renamed = { ...initialCars[0], model: "Local edition" };
    values.set("driverent-cars-v1", JSON.stringify([renamed]));
    const result = loadFleet();
    expect(result).toHaveLength(13);
    expect(result[0]).toEqual(renamed);
    expect(result.some((car) => car.id === "2")).toBe(false);
  });

  it("does not reset edits or deletions after the upgrade", () => {
    values.set(fleetStorageKey, "[]");
    values.set("driverent-cars-v1", JSON.stringify(initialCars.slice(0, 12)));
    expect(loadFleet()).toEqual([]);
  });
});
