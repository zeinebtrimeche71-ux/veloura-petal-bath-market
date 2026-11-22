import type { ProductTranslations } from "@/i18n/types";
import { validateProductImage } from "@/lib/product-image";
import {
  type Category,
  type CategoryInfo,
  type CustomerSummary,
  type Message,
  type Order,
  type OrderStatus,
  type Product,
  type ProductStatus,
  type ProductTag,
  type Review,
  type StoreSettings,
  type Subscriber,
} from "@/lib/catalog-types";
import { storeCatalogImage } from "./catalog-images";
import { makeId } from "./db";
import { nextStatuses } from "./order-service";
import { commit, getDb, resetDb } from "./store";

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

export type AdminOrderFilters = {
  status: OrderStatus | "all";
  q: string;
  range: 7 | 30 | 90 | 0;
  page: number;
  pageSize: number;
  sort: "newest" | "oldest" | "total-desc" | "total-asc";
};

export type Paginated<T> = {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

const DAY = 86_400_000;

export async function listAdminOrders(
  filters: AdminOrderFilters,
): Promise<Paginated<Order>> {
  const db = await getDb();
  const query = filters.q.trim().toLowerCase();
  const minDate = filters.range ? Date.now() - filters.range * DAY : 0;

  const filtered = db.orders.filter((order) => {
    if (filters.status !== "all" && order.status !== filters.status) return false;
    if (minDate && new Date(order.createdAt).getTime() < minDate) return false;
    if (!query) return true;
    const haystack = [
      order.number,
      order.customer.firstName,
      order.customer.lastName,
      `${order.customer.firstName} ${order.customer.lastName}`,
      order.customer.email,
      order.customer.phone,
      order.customer.city,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });

  filtered.sort((a, b) => {
    switch (filters.sort) {
      case "oldest":
        return a.createdAt < b.createdAt ? -1 : 1;
      case "total-desc":
        return b.total - a.total;
      case "total-asc":
        return a.total - b.total;
      default:
        return a.createdAt < b.createdAt ? 1 : -1;
    }
  });

  const pageSize = Math.min(Math.max(filters.pageSize, 5), 100);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(filters.page, 1), pageCount);
  const start = (page - 1) * pageSize;

  return {
    rows: filtered.slice(start, start + pageSize),
    total: filtered.length,
    page,
    pageSize,
    pageCount,
  };
}

export async function getAdminOrder(id: string): Promise<Order | null> {
  const db = await getDb();
  return (
    db.orders.find((order) => order.id === id) ??
    db.orders.find((order) => order.number.toLowerCase() === id.toLowerCase()) ??
    null
  );
}

const STATUS_NOTES: Record<OrderStatus, string> = {
  pending: "Order placed on the storefront",
  confirmed: "Order confirmed",
  processing: "Order is being prepared",
  shipped: "Order handed to the courier",
  delivered: "Order delivered to the customer",
  cancelled: "Order cancelled",
  refunded: "Order refunded",
};

export type OrderActionResult = { ok: true; order: Order } | { ok: false; error: string };

export async function changeOrderStatus(
  id: string,
  status: OrderStatus,
  note: string,
): Promise<OrderActionResult> {
  const db = await getDb();
  const order = db.orders.find((candidate) => candidate.id === id);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status === status) return { ok: true, order };

  const allowed = nextStatuses(order.status);
  if (!allowed.includes(status)) {
    return {
      ok: false,
      error: `An order that is ${order.status} cannot move to ${status}.`,
    };
  }

  const now = new Date().toISOString();

  // Cancelling returns reserved stock to the catalogue (once).
  if (status === "cancelled") {
    const alreadyRestocked = order.timeline.some((event) => event.status === "cancelled");
    if (!alreadyRestocked) {
      for (const item of order.items) {
        const product = db.products.find((candidate) => candidate.id === item.productId);
        if (product) product.stock += item.qty;
      }
    }
  }

  if (
    status === "delivered" &&
    (order.paymentStatus === "unpaid" || order.paymentStatus === "awaiting_collection")
  ) {
    order.paymentStatus = "paid";
  }
  if (status === "cancelled") {
    order.paymentStatus =
      order.paymentStatus === "paid" ? "refunded" : "awaiting_collection";
  }
  if (status === "refunded") {
    order.paymentStatus = "refunded";
  }

  order.status = status;
  order.updatedAt = now;
  order.timeline.push({
    at: now,
    status,
    note: note.trim() || STATUS_NOTES[status],
    by: "admin",
  });
  await commit(db);
  return { ok: true, order };
}

export async function setOrderPayment(
  id: string,
  paid: boolean,
): Promise<OrderActionResult> {
  const db = await getDb();
  const order = db.orders.find((candidate) => candidate.id === id);
  if (!order) return { ok: false, error: "Order not found." };
  order.paymentStatus = paid ? "paid" : "awaiting_collection";
  order.updatedAt = new Date().toISOString();
  await commit(db);
  return { ok: true, order };
}

export async function updateOrderDetails(
  id: string,
  input: { internalNote: string; trackingNumber: string },
): Promise<OrderActionResult> {
  const db = await getDb();
  const order = db.orders.find((candidate) => candidate.id === id);
  if (!order) return { ok: false, error: "Order not found." };
  order.internalNote = input.internalNote.trim().slice(0, 2000);
  order.trackingNumber = input.trackingNumber.trim().slice(0, 60) || null;
  order.updatedAt = new Date().toISOString();
  await commit(db);
  return { ok: true, order };
}

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

export type ProductInput = {
  name: string;
  slug: string;
  category: Category;
  price: number;
  compareAtPrice: number | null;
  image: string;
  short: string;
  description: string;
  ingredients: string[];
  benefits: string[];
  size: string;
  tags: ProductTag[];
  promoEligible: boolean;
  stock: number;
  lowStockThreshold: number;
  status: ProductStatus;
  visible: boolean;
  featured: boolean;
  i18n?: ProductTranslations;
};

export type ProductListFilters = {
  q: string;
  category: Category | "all";
  status: ProductStatus | "all";
  sort: "updated" | "name" | "price-asc" | "price-desc" | "stock-asc";
  lowStockOnly: boolean;
};

export async function listAdminProducts(filters: ProductListFilters): Promise<Product[]> {
  const db = await getDb();
  const query = filters.q.trim().toLowerCase();
  return db.products
    .filter((product) => {
      if (filters.category !== "all" && product.category !== filters.category) return false;
      if (filters.status !== "all" && product.status !== filters.status) return false;
      if (filters.lowStockOnly && product.stock > product.lowStockThreshold) return false;
      if (!query) return true;
      return `${product.name} ${product.slug} ${product.short}`.toLowerCase().includes(query);
    })
    .sort((a, b) => {
      switch (filters.sort) {
        case "name":
          return a.name.localeCompare(b.name);
        case "price-asc":
          return a.price - b.price;
        case "price-desc":
          return b.price - a.price;
        case "stock-asc":
          return a.stock - b.stock;
        default:
          return a.updatedAt < b.updatedAt ? 1 : -1;
      }
    });
}

export type ProductResult =
  | { ok: true; product: Product }
  | { ok: false; error: string };

function validateProductInput(
  categories: CategoryInfo[],
  input: ProductInput,
  previousImage?: string,
): string | null {
  if (!input.name.trim()) return "A product name is required.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) {
    return "The slug can only contain lowercase letters, numbers and single hyphens.";
  }
  if (!categories.some((category) => category.id === input.category)) {
    return "Choose a valid category.";
  }
  if (!Number.isFinite(input.price) || input.price < 0) return "Price must be a positive number.";
  if (input.compareAtPrice !== null && input.compareAtPrice <= input.price) {
    return "The compare-at price must be higher than the selling price.";
  }
  if (!Number.isInteger(input.stock) || input.stock < 0) return "Stock must be a whole number.";
  if (!Number.isInteger(input.lowStockThreshold) || input.lowStockThreshold < 0) {
    return "The low-stock threshold must be a whole number.";
  }
  const image = validateProductImage(input.image);
  if (!image.ok) return image.error;
  // Existing seeded HTTP/S references may stay, but no new external hosting is
  // accepted. Incoming images must come from the admin upload control.
  if (/^https:\/\//i.test(image.value) && image.value !== previousImage) {
    return "Upload a product image.";
  }
  return null;
}

export async function createProduct(input: ProductInput): Promise<ProductResult> {
  const db = await getDb();
  const error = validateProductInput(db.categories, input);
  if (error) return { ok: false, error };
  if (db.products.some((product) => product.slug === input.slug)) {
    return { ok: false, error: "That slug is already used by another product." };
  }
  const now = new Date().toISOString();
  const stored = await storeCatalogImage(input.image.trim(), { folder: "products" });
  const product: Product = {
    ...input,
    name: input.name.trim(),
    slug: input.slug.trim(),
    image: stored.image,
    short: input.short.trim(),
    description: input.description.trim(),
    size: input.size.trim(),
    i18n: input.i18n ?? {},
    id: makeId("prd"),
    rating: 0,
    reviews: 0,
    createdAt: now,
    updatedAt: now,
  };
  db.products.push(product);
  await commit(db);
  return { ok: true, product };
}

export async function updateProduct(
  id: string,
  input: ProductInput,
): Promise<ProductResult> {
  const db = await getDb();
  const product = db.products.find((candidate) => candidate.id === id);
  if (!product) return { ok: false, error: "Product not found." };
  const error = validateProductInput(db.categories, input, product.image);
  if (error) return { ok: false, error };
  if (db.products.some((candidate) => candidate.slug === input.slug && candidate.id !== id)) {
    return { ok: false, error: "That slug is already used by another product." };
  }
  const previousSlug = product.slug;
  const stored = await storeCatalogImage(input.image.trim(), {
    folder: "products",
    previousImage: product.image,
  });
  Object.assign(product, {
    ...input,
    name: input.name.trim(),
    slug: input.slug.trim(),
    image: stored.image,
    short: input.short.trim(),
    description: input.description.trim(),
    size: input.size.trim(),
    i18n: { ...(product.i18n ?? {}), ...(input.i18n ?? {}) },
    updatedAt: new Date().toISOString(),
  });
  if (db.settings.addOnSlug === previousSlug && previousSlug !== product.slug) {
    db.settings.addOnSlug = product.slug;
  }
  await commit(db);
  return { ok: true, product };
}

export async function duplicateProduct(id: string): Promise<ProductResult> {
  const db = await getDb();
  const product = db.products.find((candidate) => candidate.id === id);
  if (!product) return { ok: false, error: "Product not found." };
  let suffix = 2;
  let slug = `${product.slug}-copy`;
  while (db.products.some((candidate) => candidate.slug === slug)) {
    slug = `${product.slug}-copy-${suffix}`;
    suffix += 1;
  }
  const now = new Date().toISOString();
  const copy: Product = {
    ...product,
    id: makeId("prd"),
    slug,
    name: `${product.name} (copy)`,
    status: "draft",
    featured: false,
    rating: 0,
    reviews: 0,
    createdAt: now,
    updatedAt: now,
  };
  db.products.push(copy);
  await commit(db);
  return { ok: true, product: copy };
}

export async function deleteProduct(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const product = db.products.find((candidate) => candidate.id === id);
  if (!product) return { ok: false, error: "Product not found." };
  db.products = db.products.filter((candidate) => candidate.id !== id);
  if (db.settings.addOnSlug === product.slug) db.settings.addOnSlug = "";
  await commit(db);
  return { ok: true };
}

export async function setProductStock(
  id: string,
  stock: number,
): Promise<ProductResult> {
  const db = await getDb();
  const product = db.products.find((candidate) => candidate.id === id);
  if (!product) return { ok: false, error: "Product not found." };
  if (!Number.isInteger(stock) || stock < 0) return { ok: false, error: "Stock must be a whole number." };
  product.stock = stock;
  product.updatedAt = new Date().toISOString();
  await commit(db);
  return { ok: true, product };
}

export async function setProductStatus(
  id: string,
  status: ProductStatus,
): Promise<ProductResult> {
  const db = await getDb();
  const product = db.products.find((candidate) => candidate.id === id);
  if (!product) return { ok: false, error: "Product not found." };
  product.status = status;
  product.updatedAt = new Date().toISOString();
  await commit(db);
  return { ok: true, product };
}

/* ------------------------------------------------------------------ */
/* Customers                                                           */
/* ------------------------------------------------------------------ */

export async function listCustomers(q = ""): Promise<CustomerSummary[]> {
  const db = await getDb();
  const query = q.trim().toLowerCase();
  const map = new Map<string, CustomerSummary>();

  for (const order of db.orders) {
    if (order.status === "cancelled" || order.status === "refunded") continue;
    const email = order.customer.email;
    const existing = map.get(email);
    if (existing) {
      existing.orders += 1;
      existing.spent = Math.round((existing.spent + order.total) * 1000) / 1000;
      if (order.createdAt < existing.firstOrderAt) existing.firstOrderAt = order.createdAt;
      if (order.createdAt > existing.lastOrderAt) {
        existing.lastOrderAt = order.createdAt;
        existing.city = order.customer.city;
        existing.phone = order.customer.phone;
        existing.name = `${order.customer.firstName} ${order.customer.lastName}`;
      }
    } else {
      map.set(email, {
        name: `${order.customer.firstName} ${order.customer.lastName}`,
        email,
        phone: order.customer.phone,
        city: order.customer.city,
        orders: 1,
        spent: order.total,
        firstOrderAt: order.createdAt,
        lastOrderAt: order.createdAt,
      });
    }
  }

  for (const account of db.customers) {
    if (map.has(account.email)) continue;
    map.set(account.email, {
      name: account.name,
      email: account.email,
      phone: account.phone,
      city: account.city,
      orders: 0,
      spent: 0,
      firstOrderAt: account.createdAt,
      lastOrderAt: account.createdAt,
    });
  }

  return [...map.values()]
    .filter((customer) =>
      query
        ? `${customer.name} ${customer.email} ${customer.phone} ${customer.city}`
            .toLowerCase()
            .includes(query)
        : true,
    )
    .sort((a, b) => b.spent - a.spent);
}

/* ------------------------------------------------------------------ */
/* Messages, reviews, subscribers                                      */
/* ------------------------------------------------------------------ */

export async function listMessages(status: Message["status"] | "all" = "all"): Promise<Message[]> {
  const db = await getDb();
  return [...db.messages]
    .filter((message) => (status === "all" ? true : message.status === status))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function setMessageStatus(
  id: string,
  status: Message["status"],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const message = db.messages.find((candidate) => candidate.id === id);
  if (!message) return { ok: false, error: "Message not found." };
  message.status = status;
  await commit(db);
  return { ok: true };
}

export async function deleteMessage(id: string): Promise<{ ok: true }> {
  const db = await getDb();
  db.messages = db.messages.filter((message) => message.id !== id);
  await commit(db);
  return { ok: true };
}

export async function listAdminReviews(
  status: Review["status"] | "all" = "all",
): Promise<Review[]> {
  const db = await getDb();
  return [...db.reviews]
    .filter((review) => (status === "all" ? true : review.status === status))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function setReviewStatus(
  id: string,
  status: Review["status"],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const review = db.reviews.find((candidate) => candidate.id === id);
  if (!review) return { ok: false, error: "Review not found." };
  const wasApproved = review.status === "approved";
  review.status = status;

  if (status === "approved" && !wasApproved) {
    const product = db.products.find((candidate) => candidate.slug === review.productSlug);
    if (product) {
      const total = product.rating * product.reviews + review.rating;
      product.reviews += 1;
      product.rating = Math.round((total / product.reviews) * 10) / 10;
    }
  }
  await commit(db);
  return { ok: true };
}

export async function listSubscribers(): Promise<Subscriber[]> {
  const db = await getDb();
  return [...db.subscribers].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

/* ------------------------------------------------------------------ */
/* Settings & data                                                     */
/* ------------------------------------------------------------------ */

export async function getSettings(): Promise<StoreSettings> {
  const db = await getDb();
  return { ...db.settings };
}

/** A settings patch may contain explicit `undefined` values from a form. */
export type StoreSettingsPatch = {
  [K in keyof StoreSettings]?: StoreSettings[K] | undefined;
};

export async function updateSettings(
  patch: StoreSettingsPatch,
): Promise<{ ok: true; settings: StoreSettings } | { ok: false; error: string }> {
  const db = await getDb();
  const clean = Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined),
  ) as Partial<StoreSettings>;
  const next: StoreSettings = { ...db.settings, ...clean };

  if (next.promoRate < 0 || next.promoRate > 0.9) {
    return { ok: false, error: "The promo rate must be between 0% and 90%." };
  }
  if (!Number.isFinite(next.deliveryFee) || next.deliveryFee < 0) {
    return { ok: false, error: "The delivery fee cannot be negative." };
  }
  if (!Number.isInteger(next.lowStockThreshold) || next.lowStockThreshold < 0) {
    return { ok: false, error: "The low-stock threshold must be a whole number." };
  }
  if (next.addOnSlug && !db.products.some((product) => product.slug === next.addOnSlug)) {
    return { ok: false, error: "The selected add-on product does not exist." };
  }

  db.settings = next;
  await commit(db);
  return { ok: true, settings: { ...next } };
}

export async function exportData(): Promise<{ json: string; filename: string }> {
  const db = await getDb();
  const safe = {
    ...db,
    customers: db.customers.map((customer) => ({
      ...customer,
      passwordHash: "[redacted]",
      salt: "[redacted]",
    })),
  };
  return {
    json: JSON.stringify(safe, null, 2),
    filename: `veloura-export-${new Date().toISOString().slice(0, 10)}.json`,
  };
}

export async function resetDemoData(): Promise<{ ok: true }> {
  await resetDb();
  return { ok: true };
}
