import type { CategoryTranslations } from "@/i18n/types";
import {
  categoryBranchIds,
  categoryTreeOrder,
  sortCategories,
  uniqueCategorySlug,
  wouldCreateCategoryCycle,
} from "@/lib/categories";
import type { Category, CategoryInfo } from "@/lib/catalog-types";
import { validateCategoryImage } from "@/lib/product-image";

import type { Paginated } from "./admin-service";
import { storeCategoryImage } from "./category-storage";
import { makeId } from "./db";
import { commit, getDb } from "./store";

export type CategoryInput = {
  name: string;
  slug: string;
  blurb: string;
  image: string;
  i18n?: CategoryTranslations;
  parentId: Category | null;
  active: boolean;
  featured: boolean;
  displayOrder: number;
  seoTitle: string;
  seoDescription: string;
};

export type AdminCategory = CategoryInfo & {
  productCount: number;
  childCount: number;
};

export type CategoryListFilters = {
  q: string;
  status: "all" | "active" | "inactive";
  parent: "all" | "top" | "child";
  featured: "all" | "featured" | "standard";
  sort: "order" | "name" | "newest" | "products";
  page: number;
  pageSize: number;
};

export type DeleteCategoryOptions = {
  reassignProductsTo?: string | null | undefined;
  reassignChildrenTo?: string | null | undefined;
};

export type CategoryMutationResult =
  | { ok: true; category: CategoryInfo }
  | { ok: false; error: string };

export type CategoryDeleteResult =
  | { ok: true; productCount: number; childCount: number }
  | { ok: false; error: string };

function buildI18n(input: CategoryInput): CategoryTranslations {
  const english = { name: input.name.trim(), blurb: input.blurb.trim() };
  return {
    en: english,
    ar: { ...english, ...(input.i18n?.ar ?? {}) },
    fr: { ...english, ...(input.i18n?.fr ?? {}) },
  };
}

function validateInput(
  categories: CategoryInfo[],
  input: CategoryInput,
  options: { excludeId?: Category; previousImage?: string } = {},
): string | null {
  if (!input.name.trim()) return "A category name is required.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) {
    return "The slug can only contain lowercase letters, numbers and single hyphens.";
  }
  if (categories.some((category) => category.slug === input.slug && category.id !== options.excludeId)) {
    return "That slug is already used by another category.";
  }
  if (input.parentId) {
    if (!categories.some((category) => category.id === input.parentId)) {
      return "Choose a valid parent category.";
    }
    if (options.excludeId && wouldCreateCategoryCycle(categories, options.excludeId, input.parentId)) {
      return "A category cannot be nested inside itself.";
    }
  }
  if (!Number.isInteger(input.displayOrder) || input.displayOrder < 0) {
    return "Display order must be a whole number.";
  }
  const image = validateCategoryImage(input.image);
  if (!image.ok) return image.error;
  // Seed asset paths may remain unchanged, but no new external URLs are accepted.
  if (/^https:\/\//i.test(image.value) && image.value !== options.previousImage) {
    return "Upload a category image.";
  }
  return null;
}

export async function listAdminCategories(
  filters: CategoryListFilters,
): Promise<Paginated<AdminCategory>> {
  const db = await getDb();
  const query = filters.q.trim().toLowerCase();
  const productCounts = new Map<Category, number>();
  for (const product of db.products) {
    productCounts.set(product.category, (productCounts.get(product.category) ?? 0) + 1);
  }
  const childCounts = new Map<Category, number>();
  for (const category of db.categories) {
    if (!category.parentId) continue;
    childCounts.set(category.parentId, (childCounts.get(category.parentId) ?? 0) + 1);
  }

  let rows: AdminCategory[] = db.categories.map((category) => ({
    ...category,
    productCount: productCounts.get(category.id) ?? 0,
    childCount: childCounts.get(category.id) ?? 0,
  }));

  if (query) {
    rows = rows.filter((category) => {
      const searchable = [
        category.name,
        category.slug,
        category.blurb,
        ...Object.values(category.i18n ?? {}).flatMap((translation) => [
          translation?.name ?? "",
          translation?.blurb ?? "",
        ]),
      ]
        .join(" ")
        .toLowerCase();
      return searchable.includes(query);
    });
  }
  if (filters.status !== "all") {
    rows = rows.filter((category) => category.active === (filters.status === "active"));
  }
  if (filters.parent !== "all") {
    rows = rows.filter((category) => (filters.parent === "top" ? !category.parentId : Boolean(category.parentId)));
  }
  if (filters.featured !== "all") {
    rows = rows.filter((category) => category.featured === (filters.featured === "featured"));
  }

  switch (filters.sort) {
    case "name":
      rows.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case "newest":
      rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case "products":
      rows.sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name));
      break;
    default: {
      const order = new Map(categoryTreeOrder(db.categories).map((category, index) => [category.id, index]));
      rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    }
  }

  const pageSize = Math.max(1, Math.min(100, filters.pageSize));
  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.max(1, Math.min(pageCount, filters.page));
  return {
    rows: rows.slice((page - 1) * pageSize, page * pageSize),
    total,
    page,
    pageSize,
    pageCount,
  };
}

export async function createCategory(input: CategoryInput): Promise<CategoryMutationResult> {
  const db = await getDb();
  const error = validateInput(db.categories, input);
  if (error) return { ok: false, error };

  const now = new Date().toISOString();
  const stored = await storeCategoryImage(input.image.trim());
  const category: CategoryInfo = {
    ...input,
    id: makeId("cat"),
    slug: uniqueCategorySlug(db.categories, input.slug),
    name: input.name.trim(),
    blurb: input.blurb.trim(),
    image: stored.image,
    imagePath: stored.imagePath,
    i18n: buildI18n(input),
    seoTitle: input.seoTitle.trim() || `${input.name.trim()} | VELOURA`,
    seoDescription: input.seoDescription.trim() || input.blurb.trim(),
    createdAt: now,
    updatedAt: now,
  };
  db.categories.push(category);
  await commit(db);
  return { ok: true, category };
}

export async function updateCategory(
  id: Category,
  input: CategoryInput,
): Promise<CategoryMutationResult> {
  const db = await getDb();
  const category = db.categories.find((candidate) => candidate.id === id);
  if (!category) return { ok: false, error: "Category not found." };
  const error = validateInput(db.categories, input, {
    excludeId: id,
    previousImage: category.image,
  });
  if (error) return { ok: false, error };

  const stored = await storeCategoryImage(input.image.trim(), category.image);
  Object.assign(category, {
    ...input,
    slug: uniqueCategorySlug(db.categories, input.slug, id),
    name: input.name.trim(),
    blurb: input.blurb.trim(),
    image: stored.image,
    imagePath: stored.imagePath,
    i18n: buildI18n(input),
    seoTitle: input.seoTitle.trim() || `${input.name.trim()} | VELOURA`,
    seoDescription: input.seoDescription.trim() || input.blurb.trim(),
    updatedAt: new Date().toISOString(),
  });
  await commit(db);
  return { ok: true, category };
}

export async function setCategoryStatus(
  id: Category,
  active: boolean,
): Promise<CategoryMutationResult> {
  const db = await getDb();
  const category = db.categories.find((candidate) => candidate.id === id);
  if (!category) return { ok: false, error: "Category not found." };
  category.active = active;
  category.updatedAt = new Date().toISOString();
  await commit(db);
  return { ok: true, category };
}

export async function setCategoryFeatured(
  id: Category,
  featured: boolean,
): Promise<CategoryMutationResult> {
  const db = await getDb();
  const category = db.categories.find((candidate) => candidate.id === id);
  if (!category) return { ok: false, error: "Category not found." };
  category.featured = featured;
  category.updatedAt = new Date().toISOString();
  await commit(db);
  return { ok: true, category };
}

export async function setCategoryOrder(
  id: Category,
  displayOrder: number,
): Promise<CategoryMutationResult> {
  const db = await getDb();
  const category = db.categories.find((candidate) => candidate.id === id);
  if (!category) return { ok: false, error: "Category not found." };
  if (!Number.isInteger(displayOrder) || displayOrder < 0) {
    return { ok: false, error: "Display order must be a whole number." };
  }
  category.displayOrder = displayOrder;
  category.updatedAt = new Date().toISOString();
  await commit(db);
  return { ok: true, category };
}

export async function moveCategory(
  id: Category,
  direction: -1 | 1,
): Promise<CategoryMutationResult> {
  const db = await getDb();
  const category = db.categories.find((candidate) => candidate.id === id);
  if (!category) return { ok: false, error: "Category not found." };
  const siblings = sortCategories(
    db.categories.filter((candidate) => candidate.parentId === category.parentId),
  );
  const index = siblings.findIndex((candidate) => candidate.id === id);
  const neighbour = siblings[index + direction];
  if (!neighbour) return { ok: true, category };
  const order = category.displayOrder;
  category.displayOrder = neighbour.displayOrder;
  neighbour.displayOrder = order;
  const now = new Date().toISOString();
  category.updatedAt = now;
  neighbour.updatedAt = now;
  await commit(db);
  return { ok: true, category };
}

export async function deleteCategory(
  id: Category,
  options: DeleteCategoryOptions,
): Promise<CategoryDeleteResult> {
  const db = await getDb();
  const category = db.categories.find((candidate) => candidate.id === id);
  if (!category) return { ok: false, error: "Category not found." };

  const branch = categoryBranchIds(db.categories, id);
  const products = db.products.filter((product) => product.category === id);
  const children = db.categories.filter((candidate) => candidate.parentId === id);

  let productTarget: Category | null = null;
  if (products.length) {
    const target = options.reassignProductsTo;
    if (!target || target === id || branch.has(target)) {
      return { ok: false, error: "Choose a safe category for the linked products." };
    }
    if (!db.categories.some((candidate) => candidate.id === target)) {
      return { ok: false, error: "Choose a safe category for the linked products." };
    }
    productTarget = target;
  }

  let childTarget: Category | null = null;
  if (children.length) {
    if (options.reassignChildrenTo === undefined) {
      return { ok: false, error: "Choose where the subcategories should move." };
    }
    const target = options.reassignChildrenTo;
    if (target !== null && (target === id || branch.has(target))) {
      return { ok: false, error: "Choose a safe parent for the subcategories." };
    }
    if (target !== null && !db.categories.some((candidate) => candidate.id === target)) {
      return { ok: false, error: "Choose a safe parent for the subcategories." };
    }
    childTarget = target;
  }

  if (productTarget) {
    for (const product of products) {
      product.category = productTarget;
      product.updatedAt = new Date().toISOString();
    }
  }
  if (children.length) {
    for (const child of children) {
      child.parentId = childTarget;
      child.updatedAt = new Date().toISOString();
    }
  }
  db.categories = db.categories.filter((candidate) => candidate.id !== id);
  await commit(db);
  return { ok: true, productCount: products.length, childCount: children.length };
}
