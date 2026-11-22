/**
 * Resolves legacy seed image paths to the URLs emitted by the production build.
 *
 * Older snapshots stored `/src/assets/<name>.jpg`, which Vite only serves in dev.
 * Importing the files here gives Vite the hashed `/assets/<name>-<hash>.jpg`
 * URLs used in production, so saved data works in both environments.
 */

import body from "@/assets/body.jpg";
import face from "@/assets/face.jpg";
import hero from "@/assets/hero.jpg";
import salts from "@/assets/salts.jpg";
import set from "@/assets/set.jpg";
import soap from "@/assets/soap.jpg";

const SEED_IMAGE_URLS: Record<string, string> = {
  "/src/assets/body.jpg": body,
  "/src/assets/face.jpg": face,
  "/src/assets/hero.jpg": hero,
  "/src/assets/salts.jpg": salts,
  "/src/assets/set.jpg": set,
  "/src/assets/soap.jpg": soap,
};

export function resolveSeedImage(value: string | null | undefined): string {
  if (!value) return "";
  return SEED_IMAGE_URLS[value.trim()] ?? value;
}
