import type { Catalog, Product, PublicOrder, Review } from "@/lib/catalog-types";
import { makeId } from "./db";
import { commit, findProductIn, getDb, storefrontCatalog } from "./store";

export type ProductDetail = {
  product: Product;
  reviews: Review[];
};

export async function loadCatalog(): Promise<Catalog> {
  const db = await getDb();
  return storefrontCatalog(db);
}

export async function loadProductDetail(slug: string): Promise<ProductDetail | null> {
  const db = await getDb();
  const product = findProductIn(db, slug);
  if (!product || product.status !== "active") return null;
  const reviews = db.reviews
    .filter((review) => review.productSlug === slug && review.status === "approved")
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return { product: { ...product }, reviews };
}

export async function loadApprovedReviews(): Promise<Review[]> {
  const db = await getDb();
  return db.reviews
    .filter((review) => review.status === "approved")
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export type SubmitReviewInput = {
  productSlug: string;
  author: string;
  city: string;
  rating: number;
  text: string;
};

export async function submitReview(
  input: SubmitReviewInput,
): Promise<{ ok: true; review: Review } | { ok: false; error: string }> {
  const db = await getDb();
  const product = findProductIn(db, input.productSlug);
  if (!product || product.status !== "active") {
    return { ok: false, error: "This product is no longer available." };
  }
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return { ok: false, error: "Choose a rating between 1 and 5." };
  }
  const text = input.text.trim();
  if (text.length < 10) return { ok: false, error: "Please write at least a few words." };
  if (text.length > 1200) return { ok: false, error: "Reviews are limited to 1200 characters." };

  const review: Review = {
    id: makeId("rev"),
    productSlug: product.slug,
    productName: product.name,
    author: input.author.trim().slice(0, 80) || "Anonymous",
    city: input.city.trim().slice(0, 80),
    rating: input.rating,
    text,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  db.reviews.push(review);
  await commit(db);
  return { ok: true, review };
}

export async function subscribeToNewsletter(
  email: string,
  source: string,
): Promise<{ ok: true; alreadySubscribed: boolean }> {
  const db = await getDb();
  const normalized = email.trim().toLowerCase();
  const existing = db.subscribers.find((subscriber) => subscriber.email === normalized);
  if (existing) return { ok: true, alreadySubscribed: true };
  db.subscribers.push({
    id: makeId("sub"),
    email: normalized,
    source: source.slice(0, 40),
    createdAt: new Date().toISOString(),
  });
  await commit(db);
  return { ok: true, alreadySubscribed: false };
}

export type ContactInput = {
  name: string;
  email: string;
  subject: string;
  body: string;
};

export async function createContactMessage(
  input: ContactInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const body = input.body.trim();
  if (body.length < 5) return { ok: false, error: "Please tell us a little more." };
  db.messages.unshift({
    id: makeId("msg"),
    name: input.name.trim().slice(0, 80) || "Guest",
    email: input.email.trim().toLowerCase(),
    subject: input.subject.trim().slice(0, 120) || "Website enquiry",
    body: body.slice(0, 4000),
    status: "new",
    createdAt: new Date().toISOString(),
  });
  await commit(db);
  return { ok: true };
}

export type { PublicOrder };
