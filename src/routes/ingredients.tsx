import { createFileRoute } from "@tanstack/react-router";
import { Leaf } from "lucide-react";

import { PageHero } from "@/components/PageHero";
import { useI18n } from "@/i18n/I18nProvider";
import { LOCALE_COOKIE, translate } from "@/i18n/translate";
import { isLocale, normalizeLocale } from "@/i18n/types";
import { seo } from "@/lib/seo";

const items = [
  ["Tunisian olive oil", "Cold-pressed and rich in antioxidants, it cleanses without stripping."],
  ["Damask rose", "Calms redness and leaves a delicate natural scent."],
  ["Prickly pear seed oil", "One of nature's richest sources of vitamin E for radiant skin."],
  ["Pink clay", "Gently draws out impurities, perfect for sensitive skin."],
  ["Shea butter", "Deeply nourishing and protective."],
  ["Argan oil", "Restores softness and elasticity."],
  ["Himalayan & Dead Sea salts", "Mineral-rich soaks that relax muscles."],
  ["Jasmine & orange blossom", "Tunisian florals that uplift the senses."],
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

export const Route = createFileRoute("/ingredients")({
  head: ({ matches }) => {
    const locale = headLocale(matches);
    return seo(
      translate(locale, "Ingredients"),
      translate(locale, "The natural Tunisian ingredients inside every VELOURA product."),
    );
  },
  component: Ingredients,
});

function Ingredients() {
  const { t } = useI18n();
  return (
    <>
      <PageHero
        eyebrow={t("Ingredients")}
        title={t("Only what nature gives")}
        text={t("Transparent, natural and carefully sourced.")}
      />
      <div className="container-v py-16 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {items.map(([title, description]) => (
          <div key={title} className="rounded-3xl bg-card border border-border p-8">
            <Leaf className="size-8 text-accent" />
            <h3 className="text-2xl mt-4">{t(title)}</h3>
            <p className="text-muted-foreground mt-2">{t(description)}</p>
          </div>
        ))}
      </div>
    </>
  );
}
