import { createFileRoute, Link } from "@tanstack/react-router";
import { Gift, Trash2 } from "lucide-react";

import { useCart } from "@/lib/cart";
import { useCatalog } from "@/lib/catalog";
import { formatTND } from "@/lib/products";
import { OrderSummary } from "@/components/OrderSummary";
import { seo } from "@/lib/seo";
import { T, useI18n } from "@/i18n/I18nProvider";
import { translate } from "@/i18n/translate";
import { localizeProduct } from "@/i18n/localize";
import type { Locale } from "@/i18n/types";

export const Route = createFileRoute("/cart")({
  head: ({ matches }) => {
    const locale = (matches[0]?.loaderData as { locale?: Locale } | undefined)?.locale ?? "en";
    return seo(
      translate(locale, "Your cart"),
      translate(locale, "Review your VELOURA cart. Free delivery on every order."),
    );
  },
  component: Cart,
});

function Cart() {
  const { lines, setQty, remove, add, totals } = useCart();
  const { bySlug, settings } = useCatalog();
  const { t, locale } = useI18n();
  const addOn = bySlug.get(settings.addOnSlug);
  const localizedAddOn = addOn ? localizeProduct(addOn, locale) : null;
  const promoPercent = Math.round(settings.promoRate * 100);

  if (!lines.length) {
    return (
      <div className="container-v py-28 text-center">
        <h1 className="text-5xl"><T>Your cart is empty</T></h1>
        <p className="mt-3 text-muted-foreground"><T>Discover our natural rituals.</T></p>
        <Link to="/shop" className="btn-primary mt-8">
          <T>Shop now</T>
        </Link>
      </div>
    );
  }

  const potential = totals.eligible * settings.promoRate;

  return (
    <div className="container-v py-12">
      <h1 className="text-5xl mb-8"><T>Your cart</T></h1>
      <div className="grid lg:grid-cols-[1fr_380px] gap-8">
        <div className="space-y-4">
          {lines.map((line) => {
            const product = bySlug.get(line.slug);
            if (!product) return null;
            const localized = localizeProduct(product, locale);
            return (
              <div
                key={line.slug}
                className="flex gap-4 items-center rounded-3xl bg-card border border-border p-4"
              >
                <img
                  src={product.image}
                  alt={localized.name}
                  width={96}
                  height={96}
                  className="size-24 rounded-2xl object-cover"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="text-2xl">{localized.name}</h3>
                  <p className="text-muted-foreground">{formatTND(product.price)}</p>
                  {product.promoEligible && (
                    <span className="text-xs rounded-full bg-secondary px-3 py-1">
                      <T>Eligible for add-on discount</T>
                    </span>
                  )}
                  {line.qty >= product.stock && (
                    <span className="block text-xs text-destructive mt-1">
                      <T>Maximum available quantity reached</T>
                    </span>
                  )}
                </div>
                <div className="flex items-center rounded-full border border-border">
                  <button
                    className="px-3 py-2"
                    onClick={() => setQty(line.slug, line.qty - 1)}
                    aria-label={t("Decrease {name}", { name: localized.name })}
                  >
                    −
                  </button>
                  <span className="w-6 text-center">{line.qty}</span>
                  <button
                    className="px-3 py-2 disabled:opacity-40"
                    onClick={() => setQty(line.slug, line.qty + 1)}
                    aria-label={t("Increase {name}", { name: localized.name })}
                    disabled={line.qty >= product.stock}
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => remove(line.slug)}
                  aria-label={t("Remove {name}", { name: localized.name })}
                  className="p-2 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-5" />
                </button>
              </div>
            );
          })}

          {localizedAddOn && !totals.hasAddOn && (
            <div className="rounded-3xl bg-blush-gradient border border-primary/30 p-6 flex flex-col sm:flex-row gap-5 items-center">
              <img
                src={localizedAddOn.image}
                alt={localizedAddOn.name}
                width={96}
                height={96}
                className="size-24 rounded-2xl object-cover"
              />
              <div className="flex-1">
                <p className="eyebrow flex items-center gap-2">
                  <Gift className="size-4" /> {t("Unlock {percent}% off", { percent: promoPercent })}
                </p>
                <h3 className="text-2xl">
                  {t("Add the {name} for {price}", {
                    name: localizedAddOn.name,
                    price: formatTND(localizedAddOn.price),
                  })}
                </h3>
                <p className="text-muted-foreground">
                  {t("You'll get {percent}% off every eligible item in your cart (soaps, bath salts, body butter)", {
                    percent: promoPercent,
                  })}
                  {potential > 0 ? (
                    <>
                      {" "}
                      {t("— that's")}{" "}
                      <strong className="text-primary">{formatTND(potential)}</strong>{" "}
                      {t("saved on this order.")}
                    </>
                  ) : (
                    "."
                  )}
                </p>
              </div>
              <button
                onClick={() => add(localizedAddOn.slug)}
                className="btn-primary shrink-0"
                disabled={localizedAddOn.stock <= 0}
              >
                {localizedAddOn.stock > 0 ? t("Add & save") : t("Sold out")}
              </button>
            </div>
          )}
          {totals.hasAddOn && (
            <p className="rounded-3xl bg-secondary p-5 text-primary">
              ✿ {t("Add-on unlocked: {percent}% off your eligible products is applied.", { percent: promoPercent })}
            </p>
          )}
        </div>
        <OrderSummary>
          <Link to="/checkout" className="btn-primary w-full">
            <T>Proceed to checkout</T>
          </Link>
          <Link to="/shop" className="text-center block text-sm text-primary">
            <T>Continue shopping</T>
          </Link>
        </OrderSummary>
      </div>
    </div>
  );
}
