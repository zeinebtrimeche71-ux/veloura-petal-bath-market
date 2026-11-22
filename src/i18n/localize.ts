import type { CategoryInfo, OrderItem, Product } from "@/lib/catalog-types";
import type { Locale } from "./types";

export type LocalizedProductFields = {
  name: string;
  short: string;
  description: string;
  ingredients: string[];
  benefits: string[];
  size: string;
};

export function localizeProduct(product: Product, locale: Locale): Product {
  if (locale === "en") return product;
  const translated = product.i18n?.[locale];
  if (!translated) return product;
  return {
    ...product,
    name: translated.name || product.name,
    short: translated.short || product.short,
    description: translated.description || product.description,
    ingredients: translated.ingredients?.length ? translated.ingredients : product.ingredients,
    benefits: translated.benefits?.length ? translated.benefits : product.benefits,
    size: translated.size || product.size,
  };
}

/** Category copy falls back to English, then to the saved base fields. */
export function localizeCategory(category: CategoryInfo, locale: Locale): CategoryInfo {
  const translation = category.i18n?.[locale];
  const english = category.i18n?.en;
  return {
    ...category,
    name: translation?.name || english?.name || category.name,
    blurb: translation?.blurb || english?.blurb || category.blurb,
  };
}

export function localizeOrderItem(
  item: OrderItem,
  locale: Locale,
): { name: string; size: string } {
  if (locale === "en") return { name: item.name, size: item.size };
  const translated = item.i18n?.[locale];
  return {
    name: translated?.name || item.name,
    size: translated?.size || item.size,
  };
}

export function formatLocaleDate(value: string, locale: Locale): string {
  const map: Record<Locale, string> = { en: "en-GB", ar: "ar-TN", fr: "fr-FR" };
  try {
    return new Date(value).toLocaleString(map[locale], {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return value;
  }
}

export function formatLocaleDateOnly(value: string, locale: Locale): string {
  const map: Record<Locale, string> = { en: "en-GB", ar: "ar-TN", fr: "fr-FR" };
  try {
    return new Date(value).toLocaleDateString(map[locale], { dateStyle: "medium" });
  } catch {
    return value;
  }
}
