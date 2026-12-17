import { useEffect, useState } from "react";
import { useI18n, type TranslationKey } from "../i18n";
import { ApiError } from "../services/api";
import { bookingService } from "../services/bookingService";
import type { BookingQuote, RentalPeriod } from "../types";
import { defaultPeriod, validateDates } from "../utils/rental";

export function useRentalQuote(carId: number | undefined, params: URLSearchParams) {
  const { t } = useI18n();
  const [period, setPeriod] = useState(() => {
    const defaults = defaultPeriod();
    return {
      start: params.get("start") || defaults.start,
      end: params.get("end") || defaults.end,
    };
  });
  const [result, setResult] = useState<{
    carId: number;
    period: RentalPeriod;
    value: BookingQuote | TranslationKey;
  }>();
  const dateError = validateDates(period);

  useEffect(() => {
    if (!carId || dateError) return;
    let active = true;
    bookingService
      .quote(carId, period)
      .then((value) => {
        if (active) setResult({ carId, period, value });
      })
      .catch((err) => {
        if (!active) return;
        const value = err instanceof ApiError && err.status === 409
          ? "details.unavailable"
          : "error.quote";
        setResult({ carId, period, value });
      });
    return () => {
      active = false;
    };
  }, [carId, period, dateError]);

  const current = result && result.carId === carId && result.period === period;
  const value = dateError || (current ? result.value : undefined);
  const summary = {
    quote: typeof value === "object" ? value : null,
    error: typeof value === "string" ? t(value) : "",
    loading: value === undefined,
  };
  return { period, setPeriod, summary };
}
