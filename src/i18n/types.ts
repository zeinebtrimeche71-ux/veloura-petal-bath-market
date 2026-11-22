export const LOCALES = ["en", "ar", "fr"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  ar: "العربية",
  fr: "Français",
};

export const LOCALE_SHORT_LABELS: Record<Locale, string> = {
  en: "EN",
  ar: "AR",
  fr: "FR",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function normalizeLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function localeDirection(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

export type TranslationValues = Record<string, string | number>;

export type TranslationDictionary = Record<string, string>;

/** Localised editable product copy. Base product fields remain the English source. */
export type ProductTranslation = {
  name: string;
  short: string;
  description: string;
  ingredients: string[];
  benefits: string[];
  size: string;
};

export type ProductTranslations = Partial<Record<Locale, ProductTranslation>>;

/** Localised editable category copy. The base fields remain the English source. */
export type CategoryTranslation = {
  name: string;
  blurb: string;
};

export type CategoryTranslations = Partial<Record<Locale, CategoryTranslation>>;
