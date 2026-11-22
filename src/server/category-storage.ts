/**
 * Category image storage seam.
 *
 * Validated uploads go to Supabase Storage when the server environment is
 * configured; otherwise they stay in the local snapshot as data URLs. The
 * admin form and category service do not need to know which backend is active.
 */

import { storeCatalogImage, type StoredCatalogImage } from "./catalog-images";

export type StoredCategoryImage = StoredCatalogImage;

export async function storeCategoryImage(
  value: string,
  previousImage?: string | null,
): Promise<StoredCategoryImage> {
  return storeCatalogImage(value, { folder: "categories", previousImage });
}
