import type { BookingStatus, RentalPeriod } from "../types";
import type { Language, TranslationKey } from "../i18n";

export const money = (n: number) =>
  new Intl.NumberFormat("en-KZ", { maximumFractionDigits: 0 }).format(n) + " ₸";

export const localDate = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const defaultPeriod = (): RentalPeriod => ({
  start: localDate(1) + "T10:00",
  end: localDate(4) + "T10:00",
});

/** Converts a naive datetime-local string (YYYY-MM-DDTHH:mm) into an Almaty ISO-8601 timestamp (+05:00). */
export function toAlmatyIso(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/(Z|[+-]\d{2}:\d{2})$/.test(trimmed)) return trimmed;
  const withSeconds = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
  return `${withSeconds}+05:00`;
}

export function formatAlmatyDateTime(iso: string, lang: Language = "en"): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "en-GB", {
    timeZone: "Asia/Almaty",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function validateDates(
  p: RentalPeriod,
  now = Date.now(),
): TranslationKey | "" {
  const a = new Date(toAlmatyIso(p.start)).getTime();
  const b = new Date(toAlmatyIso(p.end)).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return "error.invalidDates";
  if (a < now) return "error.pastPickup";
  if (b <= a) return "error.returnAfterPickup";
  return "";
}

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  const allowed: Record<BookingStatus, BookingStatus[]> = {
    pending: ["confirmed", "rejected"],
    confirmed: ["cancelled", "completed"],
    rejected: [],
    cancelled: [],
    completed: [],
  };
  return allowed[from].includes(to);
}

export function canCustomerCancel(status: BookingStatus): boolean {
  return status === "pending" || status === "confirmed";
}
