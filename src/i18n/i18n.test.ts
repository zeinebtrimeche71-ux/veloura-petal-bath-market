import { describe, expect, it } from "vitest";

import { ar } from "./locales/ar";
import { en } from "./locales/en";
import { fr } from "./locales/fr";
import { translate } from "./translate";
import { isLocale, localeDirection, normalizeLocale } from "./types";

describe("i18n", () => {
  it("keeps all locale dictionaries on the same source keys", () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  });

  it("falls back to the English source string for missing keys", () => {
    expect(translate("ar", "A key that is not translated")).toBe("A key that is not translated");
  });

  it("interpolates translation values", () => {
    expect(translate("en", "Subtotal ({count} {unit})", { count: 2, unit: "items" })).toBe(
      "Subtotal (2 items)",
    );
  });

  it("normalizes locales and maps direction", () => {
    expect(normalizeLocale("zz")).toBe("en");
    expect(isLocale("ar")).toBe(true);
    expect(localeDirection("ar")).toBe("rtl");
    expect(localeDirection("fr")).toBe("ltr");
  });
});
