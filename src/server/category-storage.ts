/**
 * Category image storage seam.
 *
 * Supabase Storage is not connected in this project. Until it is, validated
 * uploads are saved with the catalogue snapshot as data URLs — the same
 * mechanism already used by product images. This adapter is the single place to
 * swap in Supabase Storage (upload bytes, return a public URL and object path)
 * without changing the admin form or category service.
 */

export type StoredCategoryImage = {
  image: string;
  imagePath: string;
  backend: "local-snapshot";
};

export async function storeCategoryImage(value: string): Promise<StoredCategoryImage> {
  return {
    image: value,
    imagePath: value,
    backend: "local-snapshot",
  };
}
