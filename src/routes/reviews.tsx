import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { PageHero } from "@/components/PageHero";
import { getLocalizedContent } from "@/i18n/content";
import { useI18n } from "@/i18n/I18nProvider";
import { LOCALE_COOKIE, translate } from "@/i18n/translate";
import { isLocale, normalizeLocale } from "@/i18n/types";
import { publishedReviewsQuery } from "@/lib/queries";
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

export const Route = createFileRoute("/reviews")({
  head: ({ matches }) => {
    const locale = headLocale(matches);
    return seo(
      translate(locale, "Customer reviews"),
      translate(
        locale,
        "Read what VELOURA customers across Tunisia say about our natural skincare.",
      ),
    );
  },
  component: Reviews,
});

function Reviews() {
  const { t, locale } = useI18n();
  const { data: published = [] } = useQuery(publishedReviewsQuery);
  const { reviews } = getLocalizedContent(locale);

  const combined = [
    ...published.map((review) => ({
      name: review.author,
      city: review.city,
      rating: review.rating,
      text: review.text,
      product: review.productName,
    })),
    ...reviews,
  ];

  return (
    <>
      <PageHero eyebrow={t("4.9 / 5 average")} title={t("Customer reviews")} />
      <div className="container-v py-16 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {combined.map((review, index) => (
          <figure
            key={`${review.name}-${index}`}
            className="rounded-3xl bg-card border border-border p-8"
          >
            <p className="text-accent">{"★".repeat(review.rating)}</p>
            <blockquote className="font-display text-2xl italic mt-3">“{review.text}”</blockquote>
            <figcaption className="mt-4 text-muted-foreground">
              {review.name}
              {review.city ? ` · ${review.city}` : ""} —{" "}
              <span className="text-primary">{review.product}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
