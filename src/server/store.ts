import { sortCategories } from "@/lib/categories";
import type { Catalog, Product } from "@/lib/catalog-types";
import { createSeedDatabase, DB_VERSION, normalizeDatabase, type Database } from "./db";
import { persistSnapshot, readSnapshot } from "./persistence";
import { isSupabaseConfigured, readRemoteDatabase, writeRemoteDatabase } from "./supabase";

const runtime = globalThis as typeof globalThis & {
  __velouraDb?: Database | undefined;
  __velouraDbPromise?: Promise<Database> | undefined;
};

async function initialize(): Promise<Database> {
  const remote = await readRemoteDatabase();
  if (remote) {
    const normalized = normalizeDatabase(remote);
    runtime.__velouraDb = normalized;
    if (!isSupabaseConfigured()) persistSnapshot(normalized);
    return normalized;
  }

  const snapshot = isSupabaseConfigured() ? null : await readSnapshot();
  if (snapshot && typeof snapshot.version === "number" && snapshot.version <= DB_VERSION) {
    const normalized = normalizeDatabase(snapshot);
    runtime.__velouraDb = normalized;
    persistSnapshot(normalized);
    return normalized;
  }

  const seeded = createSeedDatabase();
  runtime.__velouraDb = seeded;
  await commit(seeded);
  return seeded;
}

/** Resolve the process-wide store, seeding it on first use. */
export async function getDb(): Promise<Database> {
  if (runtime.__velouraDb) return runtime.__velouraDb;
  if (!runtime.__velouraDbPromise) {
    runtime.__velouraDbPromise = initialize().finally(() => {
      runtime.__velouraDbPromise = undefined;
    });
  }
  return runtime.__velouraDbPromise;
}

/** Persist the current snapshot. Call after every mutation. */
export async function commit(db: Database): Promise<void> {
  runtime.__velouraDb = db;
  await writeRemoteDatabase(db);
  // The local JSON file is only a development fallback; never duplicate
  // customer data to disk when Supabase is the configured backend.
  if (!isSupabaseConfigured()) persistSnapshot(db);
}

/**
 * Reload the in-memory store after a server-side mutation that already wrote to
 * Supabase itself (currently atomic order placement). No write is issued here.
 */
export async function refreshDbFromRemote(): Promise<Database | null> {
  if (!isSupabaseConfigured()) return null;
  const remote = await readRemoteDatabase();
  if (!remote) return null;
  const normalized = normalizeDatabase(remote);
  runtime.__velouraDb = normalized;
  return normalized;
}

/** Replace the store with a fresh seed (used by the admin "reset demo" action). */
export async function resetDb(): Promise<Database> {
  const seeded = createSeedDatabase();
  await commit(seeded);
  return seeded;
}

export function findProductIn(db: Database, slug: string): Product | undefined {
  return db.products.find((product) => product.slug === slug);
}

/**
 * The catalogue the storefront is allowed to see: active products only.
 * Drafts and archived products stay inside the admin.
 */
export function storefrontCatalog(db: Database): Catalog {
  return {
    categories: sortCategories(db.categories.filter((category) => category.active)).map(
      (category) => ({
        ...category,
      }),
    ),
    products: db.products
      .filter((product) => product.status === "active")
      .map((product) => ({ ...product })),
    settings: { ...db.settings },
  };
}

export function catalogLookup(db: Database) {
  const index = new Map(db.products.map((product) => [product.slug, product]));
  return (slug: string) => index.get(slug);
}

export function sortByCreatedDesc<T extends { createdAt: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) =>
    a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0,
  );
}
