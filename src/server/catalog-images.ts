import { isUploadedImage } from "@/lib/product-image";

import { makeId } from "./db";
import { CATALOGUE_BUCKET, getSupabase } from "./supabase";

/**
 * Image storage seam shared by category and product uploads.
 *
 * Data-URL uploads are sent to Supabase Storage when the server environment is
 * configured. Without configuration the existing snapshot behaviour is kept.
 */

export type StoredCatalogImage = {
  image: string;
  imagePath: string;
  backend: "supabase-storage" | "local-snapshot";
};

export type StoreCatalogImageOptions = {
  folder: "categories" | "products";
  previousImage?: string | null | undefined;
};

type ParsedDataUrl = {
  bytes: Uint8Array;
  mimeType: string;
  extension: string;
};

function parseDataUrl(value: string): ParsedDataUrl | null {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return null;
  const mimeType = match[1]!;
  let binary: string;
  try {
    binary = atob(match[2]!);
  } catch {
    return null;
  }
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const extension = mimeType === "image/jpeg" ? "jpg" : mimeType.slice(6);
  return { bytes, mimeType, extension };
}

function imagePathFromValue(value: string): string {
  if (!/^https:\/\//i.test(value)) return value;
  const marker = `/storage/v1/object/public/${CATALOGUE_BUCKET}/`;
  const index = value.indexOf(marker);
  if (index === -1) return value;
  try {
    return decodeURIComponent(value.slice(index + marker.length));
  } catch {
    return value.slice(index + marker.length);
  }
}

/**
 * Stores a validated image and returns both the display URL and object path.
 * Unchanged images are passed through so editing a record never re-uploads it.
 */
export async function storeCatalogImage(
  value: string,
  options: StoreCatalogImageOptions,
): Promise<StoredCatalogImage> {
  const image = value.trim();
  const supabase = getSupabase();
  if (!supabase) {
    return { image, imagePath: image, backend: "local-snapshot" };
  }

  if (options.previousImage && image === options.previousImage) {
    const backend = image.startsWith("https://") ? "supabase-storage" : "local-snapshot";
    return { image, imagePath: imagePathFromValue(image), backend };
  }

  const parsed = isUploadedImage(image) ? parseDataUrl(image) : null;
  if (!parsed) {
    // Seed asset paths and already hosted URLs are kept as-is.
    return {
      image,
      imagePath: imagePathFromValue(image),
      backend: image.startsWith("https://") ? "supabase-storage" : "local-snapshot",
    };
  }

  const day = new Date().toISOString().slice(0, 10);
  const path = `${options.folder}/${day}/${makeId("img")}.${parsed.extension}`;
  const { error } = await supabase.storage.from(CATALOGUE_BUCKET).upload(path, parsed.bytes, {
    contentType: parsed.mimeType,
    cacheControl: "3600",
    upsert: false,
  });

  if (error) throw new Error(`Image upload failed: ${error.message}`);

  const { data } = supabase.storage.from(CATALOGUE_BUCKET).getPublicUrl(path);
  return { image: data.publicUrl, imagePath: path, backend: "supabase-storage" };
}
