import { isLocale, type CategoryTranslations, type Locale } from "@/i18n/types";
import { seedProductTranslations } from "@/i18n/product-translations";
import {
  DEFAULT_SETTINGS,
  type CategoryInfo,
  type CustomerAccount,
  type Message,
  type Order,
  type OrderEvent,
  type OrderItem,
  type OrderStatus,
  type Product,
  type Review,
  type StoreSettings,
  type Subscriber,
} from "@/lib/catalog-types";
import { computeTotals } from "@/lib/pricing";
import { seedCategories, seedProducts } from "@/lib/products";
import { resolveSeedImage } from "@/lib/seed-images";

export type CustomerRecord = CustomerAccount & {
  passwordHash: string;
  salt: string;
};

export type Database = {
  version: number;
  createdAt: string;
  products: Product[];
  categories: CategoryInfo[];
  settings: StoreSettings;
  orders: Order[];
  messages: Message[];
  subscribers: Subscriber[];
  reviews: Review[];
  customers: CustomerRecord[];
  counters: { order: number };
};

export const DB_VERSION = 2;

/**
 * Additive migration for snapshots written before multilingual invoices,
 * cash-only checkout and product image uploads. It never resets existing data.
 */
export function normalizeDatabase(db: Database): Database {
  db.products = db.products.map((product) => ({
    ...product,
    image: resolveSeedImage(product.image),
    i18n: { ...(seedProductTranslations[product.slug] ?? {}), ...(product.i18n ?? {}) },
  }));
  db.orders = db.orders.map((order) => ({
    ...order,
    invoiceNumber: order.invoiceNumber || `INV-${order.number.slice(-4)}`,
    locale: isLocale(order.locale) ? order.locale : ("en" as Locale),
    paymentStatus:
      order.paymentStatus === "unpaid" && order.paymentMethod === "cod"
        ? "awaiting_collection"
        : order.paymentStatus,
    items: order.items.map((item) => {
      const seed = seedProductTranslations[item.slug] ?? {};
      const saved = item.i18n ?? {};
      const i18n: NonNullable<OrderItem["i18n"]> = {};
      for (const locale of ["ar", "fr"] as const) {
        i18n[locale] = {
          name: saved[locale]?.name ?? seed[locale]?.name ?? item.name,
          size: saved[locale]?.size ?? seed[locale]?.size ?? item.size,
        };
      }
      return { ...item, image: resolveSeedImage(item.image), i18n };
    }),
  }));
  // Backfill admin-managed category fields on older snapshots, then add any
  // newly available seed subcategories without overwriting admin edits.
  const seedById = new Map(seedCategories.map((category) => [category.id, category]));
  const usedSlugs = new Set<string>();
  db.categories = (Array.isArray(db.categories) ? db.categories : []).map((category, index) => {
    const seed = seedById.get(category.id);
    const baseSlug = category.slug || category.id || seed?.slug || `category-${index + 1}`;
    let slug = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(slug)) slug = `${baseSlug}-${suffix++}`;
    usedSlugs.add(slug);

    const name = category.name || seed?.name || "Category";
    const blurb = category.blurb || seed?.blurb || "";
    const image = resolveSeedImage(category.image || seed?.image || "");
    const createdAt = category.createdAt || seed?.createdAt || db.createdAt;
    const i18n: CategoryTranslations = {
      en: { name, blurb },
      ...(seed?.i18n ?? {}),
      ...(category.i18n ?? {}),
    };

    return {
      ...seed,
      ...category,
      id: category.id || seed?.id || slug,
      slug,
      name,
      blurb,
      image,
      imagePath: category.imagePath ? resolveSeedImage(category.imagePath) : image,
      i18n,
      parentId: category.parentId ?? seed?.parentId ?? null,
      active: category.active ?? true,
      featured: category.featured ?? true,
      displayOrder:
        typeof category.displayOrder === "number" ? category.displayOrder : (seed?.displayOrder ?? index),
      seoTitle: category.seoTitle || `${name} | VELOURA`,
      seoDescription: category.seoDescription || blurb,
      createdAt,
      updatedAt: category.updatedAt || createdAt,
    } satisfies CategoryInfo;
  });

  const existingIds = new Set(db.categories.map((category) => category.id));
  for (const seed of seedCategories) {
    if (existingIds.has(seed.id)) continue;
    db.categories.push({ ...seed, i18n: { ...(seed.i18n ?? {}) } });
    existingIds.add(seed.id);
    usedSlugs.add(seed.slug);
  }

  db.settings = { ...db.settings, onlinePaymentEnabled: false };
  db.version = DB_VERSION;
  return db;
}

const DAY = 86_400_000;

export function makeId(prefix: string): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") {
    return `${prefix}_${cryptoApi.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
}

export function orderNumber(sequence: number, date = new Date()): string {
  return `VLR-${date.getUTCFullYear()}-${String(sequence).padStart(4, "0")}`;
}

/** Small deterministic PRNG so the demo dashboard looks the same on every boot. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

type DemoCustomer = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  postalCode: string;
  address: string;
};

const DEMO_CUSTOMERS: DemoCustomer[] = [
  { firstName: "Amira", lastName: "Ben Salah", email: "amira.bensalah@gmail.com", phone: "+216 22 145 903", city: "Tunis", postalCode: "1002", address: "14 Rue de Marseille" },
  { firstName: "Yasmine", lastName: "Khelifi", email: "yasmine.khelifi@outlook.com", phone: "+216 55 302 118", city: "Sousse", postalCode: "4000", address: "8 Avenue Habib Bourguiba" },
  { firstName: "Leila", lastName: "Mansour", email: "leila.mansour@gmail.com", phone: "+216 98 774 220", city: "Sfax", postalCode: "3000", address: "27 Rue des Oliviers" },
  { firstName: "Nour", lastName: "Hammami", email: "nour.hammami@yahoo.fr", phone: "+216 21 690 447", city: "Bizerte", postalCode: "7000", address: "3 Rue du Port" },
  { firstName: "Sarra", lastName: "Trabelsi", email: "sarra.trabelsi@gmail.com", phone: "+216 50 218 776", city: "Nabeul", postalCode: "8000", address: "19 Avenue de la Plage" },
  { firstName: "Ines", lastName: "Riahi", email: "ines.riahi@gmail.com", phone: "+216 27 904 331", city: "Monastir", postalCode: "5000", address: "6 Rue Ibn Khaldoun" },
  { firstName: "Rim", lastName: "Jaziri", email: "rim.jaziri@hotmail.com", phone: "+216 93 512 064", city: "La Marsa", postalCode: "2070", address: "41 Rue Taieb Mhiri" },
  { firstName: "Salma", lastName: "Bouazizi", email: "salma.bouazizi@gmail.com", phone: "+216 24 380 195", city: "Hammamet", postalCode: "8050", address: "12 Rue des Jasmins" },
  { firstName: "Mariem", lastName: "Gharbi", email: "mariem.gharbi@gmail.com", phone: "+216 56 771 204", city: "Kairouan", postalCode: "3100", address: "9 Rue de la Kasbah" },
  { firstName: "Dorra", lastName: "Ayari", email: "dorra.ayari@outlook.com", phone: "+216 20 663 518", city: "Gabès", postalCode: "6000", address: "22 Avenue Farhat Hached" },
  { firstName: "Hiba", lastName: "Chaabane", email: "hiba.chaabane@gmail.com", phone: "+216 52 118 970", city: "Ariana", postalCode: "2080", address: "5 Rue de l'Indépendance" },
  { firstName: "Farah", lastName: "Mejri", email: "farah.mejri@gmail.com", phone: "+216 96 240 887", city: "Djerba", postalCode: "4180", address: "17 Zone Touristique" },
];

const DEMO_STATUS_PLAN: OrderStatus[] = [
  "delivered", "delivered", "delivered", "delivered", "shipped", "shipped",
  "processing", "processing", "confirmed", "confirmed", "pending", "pending",
  "delivered", "delivered", "cancelled", "delivered", "shipped", "processing",
  "confirmed", "delivered", "pending", "delivered", "shipped", "confirmed",
  "delivered", "processing", "pending", "delivered",
];

function iso(daysAgo: number, hour = 10): string {
  const d = new Date(Date.now() - daysAgo * DAY);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
}

function demoOrderItems(rand: () => number): OrderItem[] {
  const shuffled = [...seedProducts].sort(() => rand() - 0.5);
  const count = 1 + Math.floor(rand() * 3);
  const chosen = shuffled.slice(0, count);
  const withAddOn = rand() > 0.62;
  if (withAddOn) {
    const addOnProduct = seedProducts.find((p) => p.slug === DEFAULT_SETTINGS.addOnSlug);
    if (addOnProduct && !chosen.some((p) => p.slug === addOnProduct.slug)) chosen.push(addOnProduct);
  }
  return chosen.map((product) => {
    const qty = product.price > 60 ? 1 : 1 + Math.floor(rand() * 2);
    return {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image,
      size: product.size,
      unitPrice: product.price,
      qty,
      lineTotal: product.price * qty,
      promoEligible: product.promoEligible,
    };
  });
}

function timelineFor(status: OrderStatus, createdAt: string): OrderEvent[] {
  const events: OrderEvent[] = [
    { at: createdAt, status: "pending", note: "Order placed on the storefront", by: "storefront" },
  ];
  const steps: OrderStatus[] = ["confirmed", "processing", "shipped", "delivered"];
  const targetIndex = steps.indexOf(status);
  if (status === "cancelled" || status === "refunded") {
    events.push({
      at: new Date(new Date(createdAt).getTime() + DAY * 0.6).toISOString(),
      status,
      note: status === "cancelled" ? "Cancelled before dispatch" : "Refund issued to the customer",
      by: "admin",
    });
    return events;
  }
  for (let i = 0; i <= targetIndex; i += 1) {
    const step = steps[i];
    if (!step) continue;
    events.push({
      at: new Date(new Date(createdAt).getTime() + DAY * (i + 0.4)).toISOString(),
      status: step,
      note: {
        confirmed: "Payment confirmed by phone",
        processing: "Packed in the atelier",
        shipped: "Handed to the courier",
        delivered: "Delivered to the customer",
        pending: "",
        cancelled: "",
        refunded: "",
      }[step],
      by: step === "confirmed" ? "admin" : "system",
    });
  }
  return events;
}

function seedDemoOrders(): { orders: Order[]; nextNumber: number } {
  const rand = mulberry32(20260214);
  const orders: Order[] = [];

  DEMO_STATUS_PLAN.forEach((status, index) => {
    const customer = DEMO_CUSTOMERS[index % DEMO_CUSTOMERS.length]!;
    const daysAgo = 1 + Math.floor((index / DEMO_STATUS_PLAN.length) * 29);
    const createdAt = iso(daysAgo, 8 + (index % 11));
    const items = demoOrderItems(rand);
    const lookup = (slug: string) => seedProducts.find((p) => p.slug === slug);
    const totals = computeTotals(
      items.map((i) => ({ slug: i.slug, qty: i.qty })),
      lookup,
      DEFAULT_SETTINGS,
    );
    const number = orderNumber(index + 1, new Date(createdAt));
    const delivered = status === "delivered";
    orders.push({
      id: `ord_demo_${String(index + 1).padStart(3, "0")}`,
      number,
      invoiceNumber: `INV-${String(index + 1).padStart(4, "0")}`,
      status,
      paymentStatus: delivered ? "paid" : status === "cancelled" ? "refunded" : "awaiting_collection",
      paymentMethod: "cod",
      locale: "en",
      customerId: null,
      customer: {
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        postalCode: customer.postalCode,
        notes: "",
      },
      items,
      subtotal: totals.subtotal,
      discount: totals.discount,
      delivery: totals.delivery,
      total: totals.total,
      currency: "TND",
      addOnApplied: totals.hasAddOn,
      timeline: timelineFor(status, createdAt),
      internalNote: "",
      trackingNumber: status === "shipped" || delivered ? `TN-${number.slice(-4)}-${customer.city.slice(0, 3).toUpperCase()}` : null,
      createdAt,
      updatedAt: createdAt,
      isDemo: true,
    });
  });

  return { orders: orders.reverse(), nextNumber: DEMO_STATUS_PLAN.length + 1 };
}

function seedMessages(): Message[] {
  return [
    {
      id: "msg_demo_001",
      name: "Nadia B.",
      email: "nadia.b@example.com",
      subject: "Wholesale enquiry",
      body: "Hello! I run a small spa in Hammamet and would love to stock your soaps and bath salts. Could you send me your wholesale price list?",
      status: "new",
      createdAt: iso(1, 11),
    },
    {
      id: "msg_demo_002",
      name: "Karim T.",
      email: "karim.t@example.com",
      subject: "Gift wrapping",
      body: "Can I add a handwritten note to the Self-Care Ritual Set? It's a gift for my mother.",
      status: "new",
      createdAt: iso(2, 15),
    },
    {
      id: "msg_demo_003",
      name: "Sonia M.",
      email: "sonia.m@example.com",
      subject: "Order VLR-2026-0007",
      body: "The parcel arrived today and everything smells incredible. Thank you for the little extra soap!",
      status: "read",
      createdAt: iso(6, 9),
    },
  ];
}

function seedReviews(): Review[] {
  return [
    {
      id: "rev_demo_001",
      productSlug: "rose-clay-soap",
      productName: "Rose Clay Soap",
      author: "Emna K.",
      city: "Tunis",
      rating: 5,
      text: "My skin feels calm and soft after the first week. The rose scent is subtle and natural.",
      status: "pending",
      createdAt: iso(1, 18),
    },
    {
      id: "rev_demo_002",
      productSlug: "pink-bath-salts",
      productName: "Rose & Lavender Bath Salts",
      author: "Sami B.",
      city: "Sousse",
      rating: 4,
      text: "Lovely evening ritual. I would love a larger format for the winter.",
      status: "pending",
      createdAt: iso(3, 20),
    },
    {
      id: "rev_demo_003",
      productSlug: "self-care-set",
      productName: "The Self-Care Ritual Set",
      author: "Meriem L.",
      city: "La Marsa",
      rating: 5,
      text: "The packaging alone makes it the perfect gift. Everything inside is beautiful.",
      status: "approved",
      createdAt: iso(9, 13),
    },
  ];
}

function seedSubscribers(): Subscriber[] {
  return DEMO_CUSTOMERS.slice(0, 6).map((customer, index) => ({
    id: `sub_demo_${index + 1}`,
    email: customer.email,
    source: index % 2 === 0 ? "footer" : "homepage",
    createdAt: iso(index * 3 + 1, 12),
  }));
}

export function createSeedDatabase(): Database {
  const { orders, nextNumber } = seedDemoOrders();
  return normalizeDatabase({
    version: DB_VERSION,
    createdAt: new Date().toISOString(),
    products: seedProducts.map((product) => ({ ...product })),
    categories: seedCategories.map((category) => ({ ...category })),
    settings: { ...DEFAULT_SETTINGS },
    orders,
    messages: seedMessages(),
    subscribers: seedSubscribers(),
    reviews: seedReviews(),
    customers: [],
    counters: { order: nextNumber },
  });
}
