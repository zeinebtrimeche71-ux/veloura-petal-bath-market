/**
 * Shared domain types.
 *
 * These types are the contract between the storefront, the server layer and the
 * admin dashboard. They are intentionally free of React and of any persistence
 * concern so the same shapes can move to a database later without a rewrite.
 */

import type { CategoryTranslations, Locale, ProductTranslations } from "@/i18n/types";

/**
 * Categories are admin-managed slugs. The seed IDs below are kept only so the
 * starting catalogue and older data remain readable.
 */
export type Category = string;

export type ProductTag = "bestseller" | "new";
export type ProductStatus = "active" | "draft" | "archived";

export type CategoryInfo = {
  /** Stable internal ID; new categories use the same value as `slug`. */
  id: Category;
  /** Editable SEO slug used in public links. */
  slug: string;
  name: string;
  /** Public display image (data URL for uploads, asset path for seed data). */
  image: string;
  /** Storage reference. Matches `image` until object storage is connected. */
  imagePath: string;
  blurb: string;
  i18n?: CategoryTranslations;
  parentId: Category | null;
  active: boolean;
  featured: boolean;
  displayOrder: number;
  seoTitle: string;
  seoDescription: string;
  createdAt: string;
  updatedAt: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: Category;
  /** Selling price in TND. */
  price: number;
  /** Optional "was" price used to show a strike-through. */
  compareAtPrice: number | null;
  image: string;
  short: string;
  description: string;
  ingredients: string[];
  benefits: string[];
  size: string;
  rating: number;
  /** Number of published reviews shown on the storefront. */
  reviews: number;
  tags: ProductTag[];
  /** Eligible for the add-on promo discount. */
  promoEligible: boolean;
  stock: number;
  lowStockThreshold: number;
  status: ProductStatus;
  /** Shown in the storefront catalogue (the add-on product is hidden). */
  visible: boolean;
  featured: boolean;
  /** Static, admin-managed translations. English remains in the base fields. */
  i18n?: ProductTranslations;
  createdAt: string;
  updatedAt: string;
};

export type StoreSettings = {
  currency: "TND";
  /** 0.15 = 15% off eligible items when the add-on is in the cart. */
  promoRate: number;
  deliveryFee: number;
  freeDelivery: boolean;
  addOnSlug: string;
  announcement: string;
  supportEmail: string;
  supportPhone: string;
  onlinePaymentEnabled: boolean;
  lowStockThreshold: number;
  storeOpen: boolean;
};

export type Catalog = {
  categories: CategoryInfo[];
  products: Product[];
  settings: StoreSettings;
};

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentStatus = "awaiting_collection" | "unpaid" | "paid" | "refunded";
/** `card` is retained only so historic orders can still be displayed. */
export type PaymentMethod = "cod" | "card";

export type OrderItem = {
  productId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  unitPrice: number;
  qty: number;
  lineTotal: number;
  promoEligible: boolean;
  /** Saved translation snapshots used by multilingual invoices. */
  i18n?: Partial<Record<Locale, { name: string; size: string }>>;
};

export type OrderCustomer = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  notes: string;
};

export type OrderEvent = {
  at: string;
  status: OrderStatus;
  note: string;
  by: "storefront" | "admin" | "system";
};

export type Order = {
  id: string;
  number: string;
  invoiceNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  /** Language selected when the order was placed; drives invoice rendering. */
  locale: Locale;
  paymentMethod: PaymentMethod;
  customerId: string | null;
  customer: OrderCustomer;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  delivery: number;
  total: number;
  currency: "TND";
  addOnApplied: boolean;
  timeline: OrderEvent[];
  internalNote: string;
  trackingNumber: string | null;
  createdAt: string;
  updatedAt: string;
  isDemo: boolean;
};

export type CustomerSummary = {
  name: string;
  email: string;
  phone: string;
  city: string;
  orders: number;
  spent: number;
  firstOrderAt: string;
  lastOrderAt: string;
};

export type Message = {
  id: string;
  name: string;
  email: string;
  subject: string;
  body: string;
  status: "new" | "read" | "archived";
  createdAt: string;
};

export type Subscriber = {
  id: string;
  email: string;
  source: string;
  createdAt: string;
};

export type Review = {
  id: string;
  productSlug: string;
  productName: string;
  author: string;
  city: string;
  rating: number;
  text: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
};

export type CustomerAccount = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  createdAt: string;
  lastLoginAt: string | null;
};

/** An order as exposed to the customer who owns it (no internal notes). */
export type PublicOrder = Omit<Order, "internalNote" | "isDemo">;

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

/**
 * Allowed status transitions. Shared by the server (validation) and the admin
 * UI (which buttons to show) so both always agree.
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

export function nextStatuses(status: OrderStatus): OrderStatus[] {
  return ORDER_TRANSITIONS[status] ?? [];
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  awaiting_collection: "Awaiting collection",
  unpaid: "Unpaid",
  paid: "Paid",
  refunded: "Refunded",
};

/** Seed IDs only. Admin-created categories live in the server catalogue. */
export const CATEGORY_IDS: Category[] = [
  "natural-soaps",
  "bath-salts",
  "face-care",
  "body-care",
  "special-sets",
];

export const DEFAULT_SETTINGS: StoreSettings = {
  currency: "TND",
  promoRate: 0.15,
  deliveryFee: 0,
  freeDelivery: true,
  addOnSlug: "petal-mini-soap",
  announcement: "Free delivery everywhere in Tunisia — on every order",
  supportEmail: "hello@veloura.tn",
  supportPhone: "+216 00 000 000",
  onlinePaymentEnabled: false,
  lowStockThreshold: 20,
  storeOpen: true,
};
