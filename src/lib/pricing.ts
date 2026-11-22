import { DEFAULT_SETTINGS, type Product, type StoreSettings } from "./catalog-types";
import { findProduct } from "./products";

/**
 * Pure pricing rules for the store.
 *
 * The storefront uses these numbers to render the cart and checkout summary;
 * the server runs the exact same function when it creates an order. Prices are
 * never trusted from the client.
 *
 * Rules (unchanged from the original shop):
 *  - The add-on product in the cart unlocks a percentage discount.
 *  - Only products flagged `promoEligible` receive the discount.
 *  - Delivery is free unless the store config says otherwise.
 */

export const PROMO_RATE = DEFAULT_SETTINGS.promoRate;
export const DELIVERY_FEE = DEFAULT_SETTINGS.deliveryFee;

export type Line = { slug: string; qty: number };

export type PricingConfig = Pick<
  StoreSettings,
  "promoRate" | "deliveryFee" | "freeDelivery" | "addOnSlug"
>;

export type PriceLookup = (slug: string) => Pick<Product, "price" | "promoEligible"> | undefined;

const defaultLookup: PriceLookup = (slug) => findProduct(slug);

export const round3 = (n: number) => Math.round(n * 1000) / 1000;

export type Totals = {
  subtotal: number;
  eligible: number;
  discount: number;
  hasAddOn: boolean;
  delivery: number;
  total: number;
  itemCount: number;
};

export function computeTotals(
  lines: Line[],
  lookup: PriceLookup = defaultLookup,
  config: PricingConfig = DEFAULT_SETTINGS,
): Totals {
  const hasAddOn = lines.some((l) => l.slug === config.addOnSlug && l.qty > 0);
  let subtotal = 0;
  let eligible = 0;
  let itemCount = 0;

  for (const line of lines) {
    const product = lookup(line.slug);
    if (!product || line.qty <= 0) continue;
    const lineTotal = product.price * line.qty;
    subtotal += lineTotal;
    itemCount += line.qty;
    if (product.promoEligible) eligible += lineTotal;
  }

  subtotal = round3(subtotal);
  eligible = round3(eligible);
  const discount = hasAddOn ? round3(eligible * config.promoRate) : 0;
  const delivery = config.freeDelivery ? 0 : config.deliveryFee;
  const total = round3(subtotal - discount + delivery);

  return { subtotal, eligible, discount, hasAddOn, delivery, total, itemCount };
}
