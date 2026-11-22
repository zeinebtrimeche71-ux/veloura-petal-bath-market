/**
 * Shared validation for images saved with catalogue records.
 *
 * New uploads are base64 data URLs stored in the existing store so they survive
 * snapshots without a new hosting service. Existing relative and HTTPS image
 * references remain valid for backwards compatibility.
 */

export const PRODUCT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const PRODUCT_IMAGE_DATA_URL_MAX_LENGTH =
  Math.ceil((PRODUCT_IMAGE_MAX_BYTES / 3) * 4) + 120;

export const CATEGORY_IMAGE_MAX_BYTES = PRODUCT_IMAGE_MAX_BYTES;
export const CATEGORY_IMAGE_DATA_URL_MAX_LENGTH = PRODUCT_IMAGE_DATA_URL_MAX_LENGTH;

const DATA_URL = /^data:(image\/jpeg|image\/png|image\/webp);base64,([A-Za-z0-9+/]+={0,2})$/;

export type StoredImageResult =
  | { ok: true; value: string; mimeType: string | null }
  | { ok: false; error: string };

export type ProductImageResult = StoredImageResult;

function hasSignature(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

function validateDataUrl(
  mimeType: string,
  base64: string,
  label: string,
): StoredImageResult {
  let binary: string;
  try {
    binary = atob(base64);
  } catch {
    return { ok: false, error: `Upload a ${label}.` };
  }
  if (binary.length > PRODUCT_IMAGE_MAX_BYTES) {
    return { ok: false, error: "The image must be 5 MB or smaller." };
  }
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));

  const isJpeg =
    mimeType === "image/jpeg" && hasSignature(bytes, [0xff, 0xd8, 0xff]);
  const isPng =
    mimeType === "image/png" &&
    hasSignature(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const isWebp =
    mimeType === "image/webp" &&
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";

  if (!isJpeg && !isPng && !isWebp) {
    return { ok: false, error: "Only JPG, JPEG, PNG or WEBP images are accepted." };
  }
  return { ok: true, value: `data:${mimeType};base64,${base64}`, mimeType };
}

/** Validates a saved image reference or a newly uploaded data URL. */
export function validateStoredImage(value: string, label: string): StoredImageResult {
  const trimmed = value.trim();
  if (!trimmed) return { ok: false, error: `Upload a ${label}.` };
  if (trimmed.length > PRODUCT_IMAGE_DATA_URL_MAX_LENGTH) {
    return { ok: false, error: "The image must be 5 MB or smaller." };
  }
  const match = DATA_URL.exec(trimmed);
  if (match) return validateDataUrl(match[1]!, match[2]!, label);

  // Preserve existing seeded/static or previously saved HTTPS references.
  if (/^\/(?!\/)[^\s]+$/.test(trimmed) || /^https:\/\/[^\s]+$/i.test(trimmed)) {
    return { ok: true, value: trimmed, mimeType: null };
  }
  return { ok: false, error: `Upload a ${label}.` };
}

export function validateProductImage(value: string): ProductImageResult {
  return validateStoredImage(value, "product image");
}

export function validateCategoryImage(value: string): StoredImageResult {
  return validateStoredImage(value, "category image");
}

export function isUploadedImage(value: string): boolean {
  return DATA_URL.test(value);
}
