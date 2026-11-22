/**
 * Pure category-tree helpers shared by the admin, the server and the storefront.
 * No React or persistence concerns belong here.
 */

import type { Category, CategoryInfo } from "./catalog-types";

export function slugifyCategory(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function sortCategories(categories: CategoryInfo[]): CategoryInfo[] {
  return [...categories].sort((a, b) => {
    if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
    const name = a.name.localeCompare(b.name);
    if (name) return name;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function topLevelCategories(categories: CategoryInfo[]): CategoryInfo[] {
  return sortCategories(categories.filter((category) => !category.parentId));
}

/** Resolves a public category URL, preferring the editable slug over a legacy id. */
export function findCategoryBySlugOrId(
  categories: CategoryInfo[],
  slugOrId: string,
): CategoryInfo | undefined {
  return (
    categories.find((category) => category.slug === slugOrId) ??
    categories.find((category) => category.id === slugOrId)
  );
}

export function childCategories(categories: CategoryInfo[], parentId: Category): CategoryInfo[] {
  return sortCategories(categories.filter((category) => category.parentId === parentId));
}

/** Display-order order with each category followed by its children. */
export function categoryTreeOrder(categories: CategoryInfo[]): CategoryInfo[] {
  const result: CategoryInfo[] = [];
  const seen = new Set<Category>();
  const visit = (parentId: Category | null) => {
    for (const category of sortCategories(categories.filter((item) => item.parentId === parentId))) {
      if (seen.has(category.id)) continue;
      seen.add(category.id);
      result.push(category);
      visit(category.id);
    }
  };
  visit(null);
  // Orphaned rows (e.g. a deleted parent) still appear at the end.
  for (const category of sortCategories(categories)) {
    if (!seen.has(category.id)) result.push(category);
  }
  return result;
}

/** Returns the selected category and all of its descendants. */
export function categoryBranchIds(categories: CategoryInfo[], id: Category): Set<Category> {
  const result = new Set<Category>([id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const category of categories) {
      if (category.parentId && result.has(category.parentId) && !result.has(category.id)) {
        result.add(category.id);
        changed = true;
      }
    }
  }
  return result;
}

/** Root-to-leaf category chain for breadcrumbs. */
export function categoryPath(categories: CategoryInfo[], id: Category): CategoryInfo[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const path: CategoryInfo[] = [];
  const seen = new Set<Category>();
  let current = byId.get(id);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return path;
}

export function isCategoryDescendant(
  categories: CategoryInfo[],
  candidateId: Category,
  ancestorId: Category,
): boolean {
  const byId = new Map(categories.map((category) => [category.id, category]));
  let current = byId.get(candidateId)?.parentId ?? null;
  const seen = new Set<Category>([candidateId]);
  while (current && !seen.has(current)) {
    if (current === ancestorId) return true;
    seen.add(current);
    current = byId.get(current)?.parentId ?? null;
  }
  return false;
}

export function wouldCreateCategoryCycle(
  categories: CategoryInfo[],
  id: Category,
  parentId: Category | null,
): boolean {
  if (!parentId || parentId === id) return parentId === id;
  return isCategoryDescendant(categories, parentId, id);
}

export function uniqueCategorySlug(
  categories: CategoryInfo[],
  value: string,
  excludeId?: Category,
): string {
  const base = slugifyCategory(value) || "category";
  const used = new Set(
    categories.filter((category) => category.id !== excludeId).map((category) => category.slug),
  );
  if (!used.has(base)) return base;
  let suffix = 2;
  while (used.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}
