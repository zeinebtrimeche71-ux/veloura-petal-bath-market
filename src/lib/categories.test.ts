import { describe, expect, it } from "vitest";

import type { Database } from "@/server/db";
import { storefrontCatalog } from "@/server/store";
import type { CategoryInfo } from "./catalog-types";
import {
  categoryBranchIds,
  categoryPath,
  categoryTreeOrder,
  findCategoryBySlugOrId,
  slugifyCategory,
  topLevelCategories,
  uniqueCategorySlug,
  wouldCreateCategoryCycle,
} from "./categories";
import { validateCategoryImage } from "./product-image";

function category(id: string, overrides: Partial<CategoryInfo> = {}): CategoryInfo {
  return {
    id,
    slug: id,
    name: id,
    image: "/src/assets/soap.jpg",
    imagePath: "/src/assets/soap.jpg",
    blurb: "",
    parentId: null,
    active: true,
    featured: false,
    displayOrder: 0,
    seoTitle: "",
    seoDescription: "",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

const tree: CategoryInfo[] = [
  category("natural-soaps", { name: "Natural Soaps", displayOrder: 1 }),
  category("lavender", { name: "Lavender", parentId: "natural-soaps", displayOrder: 2 }),
  category("rose", { name: "Rose", parentId: "natural-soaps", displayOrder: 1 }),
  category("bath-salts", { name: "Bath Salts", displayOrder: 0 }),
  category("ocean", { name: "Ocean", parentId: "bath-salts", displayOrder: 0 }),
];

function pngDataUrl(): string {
  const bytes = "89504e470d0a1a0a".padEnd(40, "0");
  let binary = "";
  for (let index = 0; index < bytes.length; index += 2) {
    binary += String.fromCharCode(Number.parseInt(bytes.slice(index, index + 2), 16));
  }
  return `data:image/png;base64,${btoa(binary)}`;
}

describe("category tree helpers", () => {
  it("slugifies names and keeps slugs unique", () => {
    expect(slugifyCategory("Crème & Berries!")).toBe("creme-berries");
    expect(uniqueCategorySlug(tree, "Rose")).toBe("rose-2");
    expect(uniqueCategorySlug(tree, "Rose", "rose")).toBe("rose");
  });

  it("resolves public category URLs by slug, with legacy id fallback", () => {
    expect(findCategoryBySlugOrId(tree, "rose")?.id).toBe("rose");
    expect(findCategoryBySlugOrId(tree, "lavender")?.id).toBe("lavender");
    expect(findCategoryBySlugOrId(tree, "missing")).toBeUndefined();
  });

  it("orders parents and children by display order", () => {
    expect(topLevelCategories(tree).map((item) => item.id)).toEqual(["bath-salts", "natural-soaps"]);
    expect(categoryTreeOrder(tree).map((item) => item.id)).toEqual([
      "bath-salts",
      "ocean",
      "natural-soaps",
      "rose",
      "lavender",
    ]);
  });

  it("resolves branches and breadcrumb paths", () => {
    expect([...categoryBranchIds(tree, "natural-soaps")]).toEqual([
      "natural-soaps",
      "lavender",
      "rose",
    ]);
    expect(categoryPath(tree, "lavender").map((item) => item.id)).toEqual([
      "natural-soaps",
      "lavender",
    ]);
  });

  it("prevents self-nesting and parent cycles", () => {
    expect(wouldCreateCategoryCycle(tree, "natural-soaps", "natural-soaps")).toBe(true);
    expect(wouldCreateCategoryCycle(tree, "natural-soaps", "lavender")).toBe(true);
    expect(wouldCreateCategoryCycle(tree, "natural-soaps", "bath-salts")).toBe(false);
    expect(wouldCreateCategoryCycle(tree, "natural-soaps", null)).toBe(false);
  });
});

describe("public catalog visibility", () => {
  it("exposes only active categories in display order", () => {
    const db = {
      categories: [
        category("featured-first", { displayOrder: 1 }),
        category("hidden", { active: false, displayOrder: 0 }),
        category("shown-first", { displayOrder: 0 }),
      ],
      products: [],
      settings: {},
    } as unknown as Database;

    expect(storefrontCatalog(db).categories.map((item) => item.id)).toEqual([
      "shown-first",
      "featured-first",
    ]);
  });
});

describe("category image validation", () => {
  it("accepts seeded references and real PNG uploads", () => {
    expect(validateCategoryImage("/src/assets/salts.jpg").ok).toBe(true);
    expect(validateCategoryImage(pngDataUrl()).ok).toBe(true);
  });

  it("rejects temporary or invalid image data", () => {
    expect(validateCategoryImage("blob:http://localhost/preview").ok).toBe(false);
    expect(validateCategoryImage("data:image/png;base64,Zm9v").ok).toBe(false);
  });
});
