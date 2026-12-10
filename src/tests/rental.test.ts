import { describe, it, expect } from "vitest";
import {
  canCustomerCancel,
  canTransition,
  formatAlmatyDateTime,
  money,
  toAlmatyIso,
  validateDates,
} from "../utils/rental";
import { mapCar, mapSearch, toCarPayload } from "../services/mappers";

describe("Almaty date conversion and validation", () => {
  it("appends explicit +05:00 offset to naive datetime-local values", () => {
    expect(toAlmatyIso("2030-01-01T10:00")).toBe("2030-01-01T10:00:00+05:00");
    expect(toAlmatyIso("2030-01-01T10:00:00+05:00")).toBe(
      "2030-01-01T10:00:00+05:00",
    );
    expect(toAlmatyIso("2030-01-01T05:00:00Z")).toBe("2030-01-01T05:00:00Z");
  });

  it("formats ISO timestamps in Asia/Almaty for EN and RU", () => {
    const enFormatted = formatAlmatyDateTime("2030-01-01T05:00:00Z", "en");
    const ruFormatted = formatAlmatyDateTime("2030-01-01T05:00:00Z", "ru");
    expect(enFormatted).toContain("10:00");
    expect(ruFormatted).toContain("10:00");
  });

  it("validates malformed, past, and reversed periods", () => {
    expect(validateDates({ start: "bad", end: "bad" })).toBe(
      "error.invalidDates",
    );
    expect(
      validateDates({ start: "2000-01-01T10:00", end: "2000-01-02T10:00" }),
    ).toBe("error.pastPickup");
    expect(
      validateDates({ start: "2099-01-04T10:00", end: "2099-01-01T10:00" }),
    ).toBe("error.returnAfterPickup");
    expect(
      validateDates({ start: "2099-01-01T10:00", end: "2099-01-04T10:00" }),
    ).toBe("");
  });
});

describe("booking lifecycle rules", () => {
  it("matches backend admin transition matrix", () => {
    expect(canTransition("pending", "confirmed")).toBe(true);
    expect(canTransition("pending", "rejected")).toBe(true);
    expect(canTransition("pending", "completed")).toBe(false);
    expect(canTransition("confirmed", "cancelled")).toBe(true);
    expect(canTransition("confirmed", "completed")).toBe(true);
    expect(canTransition("cancelled", "confirmed")).toBe(false);
    expect(canTransition("rejected", "confirmed")).toBe(false);
    expect(canTransition("completed", "cancelled")).toBe(false);
  });

  it("allows customers to cancel only pending or confirmed bookings", () => {
    expect(canCustomerCancel("pending")).toBe(true);
    expect(canCustomerCancel("confirmed")).toBe(true);
    expect(canCustomerCancel("cancelled")).toBe(false);
    expect(canCustomerCancel("rejected")).toBe(false);
    expect(canCustomerCancel("completed")).toBe(false);
  });
});

describe("DTO mappers and currency", () => {
  it("formats KZT cleanly", () => {
    expect(money(25000)).toBe("25,000 ₸");
  });

  it("maps car DTOs and payloads symmetrically", () => {
    const car = mapCar({
      id: 7,
      brand: "Toyota",
      model: "Camry",
      year: 2024,
      car_class: "comfort",
      transmission: "automatic",
      seats: 5,
      description: "Reliable sedan",
      image_url: "/images/fleet/camry.jpg",
      hourly_price: 2500,
      daily_price: 25000,
      is_active: true,
    });
    expect(car.carClass).toBe("comfort");
    expect(car.dailyPrice).toBe(25000);
    expect(toCarPayload(car)).toMatchObject({
      brand: "Toyota",
      car_class: "comfort",
      hourly_price: 2500,
      daily_price: 25000,
      is_active: true,
    });
  });

  it("maps multi-entity search payloads", () => {
    const result = mapSearch({
      query: "almaty",
      cars: [],
      locations: [
        {
          id: 1,
          name: "Almaty Airport",
          address: "Mailin St 2",
          district: "Turksib",
          working_hours: "24/7",
          phone: "+7 727 270 3333",
          is_active: true,
        },
      ],
      reviews: [
        {
          id: 3,
          user_id: 2,
          user_name: "Amina",
          car_id: 1,
          rating: 5,
          comment: "Smooth pickup at Almaty Airport",
          created_at: "2030-01-01T10:00:00+05:00",
          car_title: "Toyota Camry",
        },
      ],
      bookings: [],
    });
    expect(result.locations).toHaveLength(1);
    expect(result.reviews[0].userName).toBe("Amina");
    expect(result.reviews[0].carTitle).toBe("Toyota Camry");
  });
});
