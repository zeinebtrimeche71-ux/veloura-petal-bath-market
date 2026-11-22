import { createFileRoute } from "@tanstack/react-router";

import { PageHero } from "@/components/PageHero";
import { useI18n } from "@/i18n/I18nProvider";
import { LOCALE_COOKIE, translate } from "@/i18n/translate";
import { isLocale, normalizeLocale } from "@/i18n/types";
import { seo } from "@/lib/seo";

const items = [
  ["Soft, balanced skin", "Gentle cleansing that respects your natural barrier."],
  ["A natural glow", "Botanical oils that brighten and hydrate."],
  ["Calm & relaxation", "Mineral bath rituals to release the day."],
  ["Kind to the planet", "Plastic-free soaps and recyclable packaging."],
  ["Made in Tunisia", "Supporting local artisans and growers."],
  ["Cruelty-free", "Never tested on animals."],
] as const;

function headLocale(matches: Array<{ loaderData?: unknown }>) {
  if (typeof document !== "undefined") {
    const entry = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${LOCALE_COOKIE}=`));
    const value = entry?.slice(LOCALE_COOKIE.length + 1);
    if (isLocale(value)) return value;
  }
  const root = matches[0]?.loaderData as { locale?: string } | undefined;
  return normalizeLocale(root?.locale);
}

export const Route = createFileRoute("/benefits")({
  head: ({ matches }) => {
    const locale = headLocale(matches);
    return seo(
      translate(locale, "Benefits"),
      translate(
        locale,
        "Why natural VELOURA skincare is good for your skin, your mood and the planet.",
      ),
    );
  },
  component: Benefits,
});

function Benefits() {
  const { t } = useI18n();
  return (
    <>
      <PageHero eyebrow={t("Benefits")} title={t("Care that shows")} />
      <div className="container-v py-16 grid md:grid-cols-3 gap-6">
        {items.map(([title, description], i) => (
          <div
            key={title}
            className="rounded-3xl bg-blush-gradient border border-border p-8"
          >
            <span className="font-display text-5xl text-rosegold-gradient">0{i + 1}</span>
            <h3 className="text-2xl mt-3">{t(title)}</h3>
            <p className="text-muted-foreground mt-2">{t(description)}</p>
          </div>
        ))}
      </div>
    </>
  );
}
