import { createFileRoute } from "@tanstack/react-router";

import { PageHero } from "@/components/PageHero";
import { getLocalizedContent } from "@/i18n/content";
import { useI18n } from "@/i18n/I18nProvider";
import { LOCALE_COOKIE, translate } from "@/i18n/translate";
import { isLocale, normalizeLocale } from "@/i18n/types";
import { seo } from "@/lib/seo";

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

export const Route = createFileRoute("/faq")({
  head: ({ matches }) => {
    const locale = headLocale(matches);
    return seo(
      translate(locale, "FAQ"),
      translate(
        locale,
        "Answers about delivery, payment, the add-on discount and VELOURA products.",
      ),
    );
  },
  component: Faq,
});

function Faq() {
  const { t, locale } = useI18n();
  const { faqs } = getLocalizedContent(locale);
  return (
    <>
      <PageHero eyebrow={t("Help")} title={t("Frequently asked questions")} />
      <div className="container-v py-16 max-w-3xl space-y-3">
        {faqs.map(({ question, answer }) => (
          <details
            key={question}
            className="rounded-3xl bg-card border border-border p-6 group"
          >
            <summary className="cursor-pointer font-display text-2xl list-none flex justify-between">
              {question}
              <span className="text-primary group-open:rotate-45 transition-transform">+</span>
            </summary>
            <p className="mt-3 text-muted-foreground text-lg">{answer}</p>
          </details>
        ))}
      </div>
    </>
  );
}
