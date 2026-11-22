import { getCookie } from "@tanstack/react-start/server";

import { LOCALE_COOKIE } from "@/i18n/translate";
import { normalizeLocale, type Locale } from "@/i18n/types";

/** Read the locale cookie inside server functions without exposing it to the client bundle. */
export function readLocale(): Locale {
  return normalizeLocale(getCookie(LOCALE_COOKIE));
}
