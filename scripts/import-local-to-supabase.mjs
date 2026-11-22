/**
 * One-time helper: pushes the local .data/veloura.json snapshot into the
 * normalized Supabase tables via the veloura_replace_state RPC.
 * Run locally only. It never prints customer data or secrets.
 *
 * Usage:
 *   node scripts/import-local-to-supabase.mjs
 *
 * Reads SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_STORAGE_BUCKET
 * from the shell or from a local, uncommitted .env.local file.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();

async function loadLocalEnv() {
  try {
    const raw = await readFile(path.join(ROOT, ".env.local"), "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
      if (!match || process.env[match[1]]) continue;
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    // No local env file; shell variables are enough.
  }
}

function requireEnv(name) {
  const value = (process.env[name] || "").trim();
  if (!value) throw new Error(`Missing ${name}. Set it in the shell or .env.local.`);
  return value;
}

function normalizeSupabaseUrl(value) {
  return value.replace(/\/+$/, "").replace(/\/rest\/v\d+$/i, "");
}

function safeSegment(value) {
  return (
    String(value)
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 60) || "image"
  );
}

function parseDataUrl(value) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value || "");
  if (!match) return null;
  const extension = match[1] === "image/jpeg" ? "jpg" : match[1].slice(6);
  return { mimeType: match[1], bytes: Buffer.from(match[2], "base64"), extension };
}

async function main() {
  await loadLocalEnv();

  const url = normalizeSupabaseUrl(requireEnv("SUPABASE_URL"));
  const key = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
  const bucket = (process.env.SUPABASE_STORAGE_BUCKET || "catalogue-images").trim();

  let db;
  try {
    db = JSON.parse(await readFile(path.join(ROOT, ".data", "veloura.json"), "utf8"));
  } catch {
    throw new Error("Could not read .data/veloura.json. Nothing was imported.");
  }
  if (!Array.isArray(db.categories) || !Array.isArray(db.products)) {
    throw new Error("The local snapshot is not a valid VELOURA database. Nothing was imported.");
  }

  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
  };

  async function uploadImage(value, folder, id) {
    const parsed = parseDataUrl(value);
    if (!parsed) return value;
    const objectPath = `import/${folder}/${safeSegment(id)}.${parsed.extension}`;
    const response = await fetch(`${url}/storage/v1/object/${bucket}/${objectPath}`, {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": parsed.mimeType,
        "x-upsert": "true",
      },
      body: parsed.bytes,
    });
    if (!response.ok) {
      throw new Error(`Image upload failed (${response.status}). No state was imported.`);
    }
    return `${url}/storage/v1/object/public/${bucket}/${objectPath}`;
  }

  for (const category of db.categories) {
    const image = await uploadImage(category.image, "categories", category.id);
    category.image = image;
    category.imagePath = image.includes("/storage/v1/object/public/")
      ? decodeURIComponent(image.split(`/object/public/${bucket}/`)[1] ?? image)
      : category.imagePath || image;
  }

  for (const product of db.products) {
    product.image = await uploadImage(product.image, "products", product.id);
  }

  const response = await fetch(`${url}/rest/v1/rpc/veloura_replace_state`, {
    method: "POST",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ state: db }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Supabase import failed (${response.status}): ${detail.slice(0, 300)}`);
  }

  console.log(
    `Imported ${db.categories.length} categories, ${db.products.length} products, ${db.orders.length} orders and ${db.customers.length} customers into the normalized Supabase tables.`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
