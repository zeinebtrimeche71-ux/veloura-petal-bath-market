import { Languages } from "lucide-react";

import { useI18n } from "@/i18n/I18nProvider";
import { LOCALES, LOCALE_SHORT_LABELS } from "@/i18n/types";

/** Compact, accessible language control used in both desktop and mobile navigation. */
export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useI18n();

  return (
    <label
      className={`inline-flex items-center gap-1 rounded-full border border-border bg-card text-foreground ${
        compact ? "h-9 px-2" : "h-10 px-3"
      }`}
      title={t("Language")}
    >
      <Languages className="size-4 text-primary shrink-0 rtl-flip" aria-hidden />
      <span className="sr-only">{t("Language")}</span>
      <select
        value={locale}
        onChange={(event) => setLocale(event.target.value as typeof locale)}
        aria-label={t("Language")}
        dir="ltr"
        className="bg-transparent text-sm font-medium outline-none cursor-pointer"
      >
        {LOCALES.map((option) => (
          <option key={option} value={option}>
            {LOCALE_SHORT_LABELS[option]}
          </option>
        ))}
      </select>
    </label>
  );
}
