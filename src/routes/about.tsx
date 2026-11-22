import { createFileRoute } from "@tanstack/react-router";

import { PageHero } from "@/components/PageHero";
import { T, useI18n } from "@/i18n/I18nProvider";
import { LOCALE_COOKIE, translate } from "@/i18n/translate";
import { isLocale, normalizeLocale } from "@/i18n/types";
import { heroImage } from "@/lib/products";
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

export const Route = createFileRoute("/about")({
  head: ({ matches }) => {
    const locale = headLocale(matches);
    return seo(
      translate(locale, "About us"),
      translate(
        locale,
        "The story of VELOURA, a Tunisian natural skincare brand handmade with love.",
      ),
    );
  },
  component: About,
});

function About() {
  const { t } = useI18n();
  return (
    <>
      <PageHero
        eyebrow={t("About us")}
        title={t("Our story")}
        text={t("Beauty Inspires Confidence — and confidence starts with care you can trust.")}
      />
      <section className="container-v py-16 grid md:grid-cols-2 gap-12 items-center">
        <img
          src={heroImage}
          alt={t("VELOURA handmade soaps")}
          width={1600}
          height={1104}
          loading="lazy"
          className="rounded-[2.5rem] shadow-soft"
        />
        <div className="space-y-5 text-lg text-muted-foreground">
          <p>
            <T>
              VELOURA was born in Tunisia from a simple wish: skincare that feels like a gift, made
              from ingredients our land gives generously — olive oil, rose, jasmine and prickly pear.
            </T>
          </p>
          <p>
            <T>
              Every soap is cold-processed in small batches, cured for weeks, then cut and wrapped by
              hand. No harsh chemicals, no shortcuts.
            </T>
          </p>
          <p className="font-display text-3xl italic text-primary">
            <T>“We create little rituals that remind every woman of her beauty.”</T>
          </p>
        </div>
      </section>
    </>
  );
}
