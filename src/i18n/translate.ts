import { ar } from "./locales/ar";
import { en } from "./locales/en";
import { fr } from "./locales/fr";
import type { Locale, TranslationValues } from "./types";

export const LOCALE_COOKIE = "veloura_locale";
export const LOCALE_STORAGE_KEY = "veloura-locale";

const dictionaries = { en, ar, fr } as const;

/** Pure translator shared by React components and server-side messages. */
export function translate(locale: Locale, key: string, values?: TranslationValues): string {
  const dictionary = dictionaries[locale] ?? dictionaries.en;
  let text = dictionary[key] ?? dictionaries.en[key] ?? key;
  if (values) {
    for (const [name, value] of Object.entries(values)) {
      text = text.replace(new RegExp(`\\{${name}\\}`, "g"), String(value));
    }
  }
  return text;
}

export function hasTranslation(locale: Locale, key: string): boolean {
  return Boolean((dictionaries[locale] ?? dictionaries.en)[key]);
}
