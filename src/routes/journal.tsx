import { createFileRoute } from "@tanstack/react-router";

import { PageHero } from "@/components/PageHero";
import { getLocalizedContent } from "@/i18n/content";
import { useI18n } from "@/i18n/I18nProvider";
import { LOCALE_COOKIE, translate } from "@/i18n/translate";
import { isLocale, normalizeLocale } from "@/i18n/types";
import { products } from "@/lib/products";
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

export const Route = createFileRoute("/journal")({
  head: ({ matches }) => {
    const locale = headLocale(matches);
    return seo(
      translate(locale, "Journal"),
      translate(locale, "Rituals, ingredient stories and skincare tips from the VELOURA journal."),
    );
  },
  component: Journal,
});

function Journal() {
  const { t, locale } = useI18n();
  const { posts } = getLocalizedContent(locale);
  return (
    <>
      <PageHero eyebrow={t("Journal")} title={t("Notes on slow beauty")} />
      <div className="container-v py-16 grid md:grid-cols-3 gap-8">
        {posts.map((p, i) => (
          <article key={p.slug} className="group">
            <img
              src={products[i + 1]!.image}
              alt={p.title}
              width={1024}
              height={1024}
              loading="lazy"
              className="rounded-3xl aspect-[4/3] object-cover"
            />
            <p className="eyebrow mt-4">
              {p.tag} · {p.date}
            </p>
            <h3 className="text-3xl mt-2 group-hover:text-primary">{p.title}</h3>
            <p className="text-muted-foreground mt-2">{p.excerpt}</p>
          </article>
        ))}
      </div>
    </>
  );
}
