import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { formatLocaleDate, formatLocaleDateOnly } from "./localize";
import {
  LOCALE_COOKIE,
  LOCALE_STORAGE_KEY,
  translate,
} from "./translate";
import {
  isLocale,
  localeDirection,
  normalizeLocale,
  type Locale,
  type TranslationValues,
} from "./types";

type I18nContextValue = {
  locale: Locale;
  dir: "ltr" | "rtl";
  setLocale: (locale: Locale) => void;
  t: (key: string, values?: TranslationValues) => string;
  formatDate: (value: string) => string;
  formatDateOnly: (value: string) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

function readCookieLocale(): Locale | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${LOCALE_COOKIE}=`));
  const value = match?.slice(LOCALE_COOKIE.length + 1);
  return isLocale(value) ? value : null;
}

function readStoredLocale(): Locale | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

export function I18nProvider({
  initialLocale,
  children,
}: {
  initialLocale?: Locale | null;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const initial = normalizeLocale(initialLocale);
    if (typeof window === "undefined") return initial;
    return readCookieLocale() ?? readStoredLocale() ?? initial;
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("lang", locale);
    root.setAttribute("dir", localeDirection(locale));
    root.setAttribute("data-locale", locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    const value = normalizeLocale(next);
    setLocaleState(value);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, value);
    } catch {
      // Storage can be disabled; the cookie still preserves the selection.
    }
    document.cookie = `${LOCALE_COOKIE}=${value}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      dir: localeDirection(locale),
      setLocale,
      t: (key, values) => translate(locale, key, values),
      formatDate: (date) => formatLocaleDate(date, locale),
      formatDateOnly: (date) => formatLocaleDateOnly(date, locale),
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used inside <I18nProvider>");
  return context;
}

/** Translate a literal source string used directly in JSX. */
export function T({
  children,
  values,
}: {
  children: string;
  values?: TranslationValues;
}) {
  const { t } = useI18n();
  return <>{t(children, values)}</>;
}
