import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CategoryInfo } from "@/lib/catalog-types";

vi.mock("@/server/persistence", () => ({
  readSnapshot: vi.fn().mockResolvedValue(null),
  persistSnapshot: vi.fn(),
}));

const { deleteCategory } = await import("./category-service");

type Runtime = typeof globalThis & { __velouraDb?: unknown };
const runtime = globalThis as Runtime;

function category(id: string, parentId: string | null = null): CategoryInfo {
  return {
    id,
    slug: id,
    name: id,
    image: "/src/assets/soap.jpg",
    imagePath: "/src/assets/soap.jpg",
    blurb: "",
    parentId,
    active: true,
    featured: false,
    displayOrder: 0,
    seoTitle: "",
    seoDescription: "",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function database(): Record<string, unknown> {
  return {
    version: 2,
    createdAt: "2026-01-01T00:00:00.000Z",
    categories: [category("parent"), category("child", "parent"), category("grandchild", "child"), category("safe")],
    products: [{ category: "parent", updatedAt: "2026-01-01T00:00:00.000Z" }],
    settings: {},
    orders: [],
    messages: [],
    subscribers: [],
    reviews: [],
    customers: [],
    counters: { order: 0 },
  };
}

let previousDb: unknown;

beforeEach(() => {
  previousDb = runtime.__velouraDb;
  runtime.__velouraDb = database();
});

afterEach(() => {
  runtime.__velouraDb = previousDb;
});

describe("safe category deletion", () => {
  it("requires an explicit target for linked products", async () => {
    const result = await deleteCategory("parent", {});
    expect(result).toEqual({
      ok: false,
      error: "Choose a safe category for the linked products.",
    });
    expect(runtime.__velouraDb).toMatchObject({
      categories: expect.arrayContaining([expect.objectContaining({ id: "parent" })]),
    });
  });

  it("rejects a product target inside the deleted branch", async () => {
    const result = await deleteCategory("parent", { reassignProductsTo: "child" });
    expect(result).toEqual({
      ok: false,
      error: "Choose a safe category for the linked products.",
    });
  });

  it("requires an explicit decision for subcategories", async () => {
    const result = await deleteCategory("parent", { reassignProductsTo: "safe" });
    expect(result).toEqual({
      ok: false,
      error: "Choose where the subcategories should move.",
    });
  });

  it("rejects a child target inside the deleted branch", async () => {
    const result = await deleteCategory("parent", {
      reassignProductsTo: "safe",
      reassignChildrenTo: "grandchild",
    });
    expect(result).toEqual({
      ok: false,
      error: "Choose a safe parent for the subcategories.",
    });
  });

  it("reassigns products and promotes children when explicitly requested", async () => {
    const result = await deleteCategory("parent", {
      reassignProductsTo: "safe",
      reassignChildrenTo: null,
    });
    expect(result).toEqual({ ok: true, productCount: 1, childCount: 1 });

    const db = runtime.__velouraDb as {
      categories: CategoryInfo[];
      products: Array<{ category: string }>;
    };
    expect(db.categories.map((item) => item.id)).not.toContain("parent");
    expect(db.categories.find((item) => item.id === "child")?.parentId).toBeNull();
    expect(db.products[0]?.category).toBe("safe");
  });
});
