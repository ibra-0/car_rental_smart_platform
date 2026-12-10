import { describe, it, expect } from "vitest";
import { en } from "../i18n/en";
import { ru } from "../i18n/ru";
import { translate } from "../i18n";

describe("i18n dictionaries", () => {
  it("keeps EN and RU keys strictly in sync with non-empty values", () => {
    const enKeys = Object.keys(en).sort();
    const ruKeys = Object.keys(ru).sort();
    expect(ruKeys).toEqual(enKeys);
    for (const key of enKeys as (keyof typeof en)[]) {
      expect(en[key].trim().length).toBeGreaterThan(0);
      expect(ru[key].trim().length).toBeGreaterThan(0);
    }
  });

  it("interpolates template parameters in both languages", () => {
    expect(translate("en", "catalog.resultsCount", { count: 12 })).toBe(
      "12 vehicles available",
    );
    expect(translate("ru", "catalog.resultsCount", { count: 12 })).toBe(
      "Найдено авто: 12",
    );
  });
});
