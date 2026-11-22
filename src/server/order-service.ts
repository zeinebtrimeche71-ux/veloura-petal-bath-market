import type { Order, OrderCustomer, OrderItem, PublicOrder } from "@/lib/catalog-types";
import { translate } from "@/i18n/translate";
import type { Locale } from "@/i18n/types";
import { computeTotals, type Line } from "@/lib/pricing";
import { makeId, orderNumber } from "./db";
import { isSupabaseConfigured, placeOrderRemote } from "./supabase";
import { commit, getDb, refreshDbFromRemote } from "./store";

export function toPublicOrder(order: Order): PublicOrder {
  const { internalNote: _internalNote, isDemo: _isDemo, ...rest } = order;
  return rest;
}

export type PlaceOrderInput = {
  lines: Line[];
  customer: Omit<OrderCustomer, "notes"> & { notes?: string };
  customerId: string | null;
  locale: Locale;
};

export type PlaceOrderResult =
  | { ok: true; order: PublicOrder }
  | { ok: false; code: "closed" | "empty" | "stock" | "invalid"; error: string };

const MAX_QTY = 20;

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const db = await getDb();
  const t = (key: string, values?: Record<string, string | number>) =>
    translate(input.locale, key, values);

  if (!db.settings.storeOpen) {
    return {
      ok: false,
      code: "closed",
      error: t("The boutique is temporarily closed. Please come back shortly."),
    };
  }

  // Normalise and merge duplicate lines before validating stock.
  const merged = new Map<string, number>();
  for (const line of input.lines) {
    if (!line || typeof line.slug !== "string") continue;
    const qty = Math.floor(Number(line.qty));
    if (!Number.isFinite(qty) || qty <= 0) continue;
    merged.set(line.slug, (merged.get(line.slug) ?? 0) + qty);
  }

  const lines: Line[] = [...merged.entries()].map(([slug, qty]) => ({ slug, qty }));
  if (lines.length === 0) {
    return { ok: false, code: "empty", error: t("Your cart is empty.") };
  }

  const lookup = (slug: string) => db.products.find((product) => product.slug === slug);
  const items: OrderItem[] = [];

  for (const line of lines) {
    const product = lookup(line.slug);
    if (!product || product.status !== "active") {
      return {
        ok: false,
        code: "invalid",
        error: t("One of the products in your cart is no longer available."),
      };
    }
    if (line.qty > MAX_QTY) {
      return {
        ok: false,
        code: "invalid",
        error: t("You can order up to {max} units of {product} at a time.", {
          max: MAX_QTY,
          product: product.name,
        }),
      };
    }
    if (product.stock < line.qty) {
      return {
        ok: false,
        code: "stock",
        error:
          product.stock === 0
            ? t("{product} is sold out.", { product: product.name })
            : t("Only {stock} left of {product}.", {
                stock: product.stock,
                product: product.name,
              }),
      };
    }
    const itemI18n: NonNullable<OrderItem["i18n"]> = {};
    for (const itemLocale of ["ar", "fr"] as const) {
      const translated = product.i18n?.[itemLocale];
      itemI18n[itemLocale] = {
        name: translated?.name || product.name,
        size: translated?.size || product.size,
      };
    }
    items.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image,
      size: product.size,
      unitPrice: product.price,
      qty: line.qty,
      lineTotal: Math.round(product.price * line.qty * 1000) / 1000,
      promoEligible: product.promoEligible,
      i18n: itemI18n,
    });
  }

  const totals = computeTotals(lines, lookup, db.settings);
  const now = new Date();
  const sequence = db.counters.order;
  const email = input.customer.email.trim().toLowerCase();
  const existingAccount = db.customers.find((customer) => customer.email === email);

  const order: Order = {
    id: makeId("ord"),
    number: orderNumber(sequence, now),
    invoiceNumber: `INV-${String(sequence).padStart(4, "0")}`,
    status: "pending",
    paymentStatus: "awaiting_collection",
    locale: input.locale,
    paymentMethod: "cod",
    customerId: input.customerId ?? existingAccount?.id ?? null,
    customer: {
      firstName: input.customer.firstName.trim().slice(0, 60),
      lastName: input.customer.lastName.trim().slice(0, 60),
      email,
      phone: input.customer.phone.trim().slice(0, 30),
      address: input.customer.address.trim().slice(0, 200),
      city: input.customer.city.trim().slice(0, 80),
      postalCode: input.customer.postalCode.trim().slice(0, 20),
      notes: (input.customer.notes ?? "").trim().slice(0, 500),
    },
    items,
    subtotal: totals.subtotal,
    discount: totals.discount,
    delivery: totals.delivery,
    total: totals.total,
    currency: "TND",
    addOnApplied: totals.hasAddOn,
    timeline: [
      {
        at: now.toISOString(),
        status: "pending",
        note: t("Order placed on the storefront"),
        by: "storefront",
      },
    ],
    internalNote: "",
    trackingNumber: null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    isDemo: false,
  };

  if (isSupabaseConfigured()) {
    const remote = await placeOrderRemote({ lines, order });
    if (!remote.ok) {
      switch (remote.code) {
        case "closed":
          return {
            ok: false,
            code: "closed",
            error: t("The boutique is temporarily closed. Please come back shortly."),
          };
        case "empty":
          return { ok: false, code: "empty", error: t("Your cart is empty.") };
        case "stock": {
          const productName = remote.product ?? "An item";
          const stock = remote.stock ?? 0;
          return {
            ok: false,
            code: "stock",
            error:
              stock === 0
                ? t("{product} is sold out.", { product: productName })
                : t("Only {stock} left of {product}.", { stock, product: productName }),
          };
        }
        default:
          return {
            ok: false,
            code: "invalid",
            error: t("One of the products in your cart is no longer available."),
          };
      }
    }

    // The RPC generates the authoritative number inside its transaction.
    order.number = remote.number;
    order.invoiceNumber = remote.invoiceNumber;
    await refreshDbFromRemote();
    return { ok: true, order: toPublicOrder(order) };
  }

  // Local fallback: decrement stock only after every line validated.
  for (const line of lines) {
    const product = lookup(line.slug);
    if (product) product.stock -= line.qty;
  }
  db.counters.order += 1;
  db.orders.unshift(order);
  await commit(db);

  return { ok: true, order: toPublicOrder(order) };
}

export async function findOrderForCustomer(
  number: string,
  email: string,
): Promise<PublicOrder | null> {
  const db = await getDb();
  const normalizedNumber = number.trim().toUpperCase();
  const normalizedEmail = email.trim().toLowerCase();
  const order = db.orders.find(
    (candidate) =>
      candidate.number.toUpperCase() === normalizedNumber &&
      candidate.customer.email.toLowerCase() === normalizedEmail,
  );
  return order ? toPublicOrder(order) : null;
}

export async function listOrdersForCustomer(
  customerId: string | null,
  email: string,
): Promise<PublicOrder[]> {
  const db = await getDb();
  const normalizedEmail = email.trim().toLowerCase();
  return db.orders
    .filter(
      (order) =>
        (customerId && order.customerId === customerId) ||
        (normalizedEmail && order.customer.email === normalizedEmail),
    )
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map(toPublicOrder);
}

export { nextStatuses } from "@/lib/catalog-types";
