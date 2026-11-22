/**
 * Non-destructive connection check for the live Supabase project.
 *
 * Usage:
 *   bun run verify:supabase
 *
 * Reads SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_STORAGE_BUCKET
 * from the shell or a local, uncommitted .env.local file.
 * It never prints keys, customer data, or image contents.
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

async function main() {
  await loadLocalEnv();

  const url = normalizeSupabaseUrl(requireEnv("SUPABASE_URL"));
  const key = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
  const bucket = (process.env.SUPABASE_STORAGE_BUCKET || "catalogue-images").trim();

  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };

  console.log("Checking Supabase connection (keys hidden)...");

  const stateResponse = await fetch(`${url}/rest/v1/rpc/veloura_read_state`, {
    method: "POST",
    headers,
    body: "{}",
  });

  if (!stateResponse.ok) {
    const detail = await stateResponse.text();
    throw new Error(
      `veloura_read_state failed (${stateResponse.status}). ` +
        `Run supabase-setup.normalized.sql first. Detail: ${detail.slice(0, 300)}`,
    );
  }

  const state = await stateResponse.json();
  if (!state || typeof state !== "object") {
    console.log("Schema OK, but no data yet. The app will seed on first request.");
  } else {
    const counts = [
      "categories",
      "products",
      "customers",
      "orders",
      "messages",
      "subscribers",
      "reviews",
    ]
      .map((name) => `${name}=${Array.isArray(state[name]) ? state[name].length : "?"}`)
      .join(", ");
    console.log(`Schema OK. Data: ${counts}`);
  }

  const bucketResponse = await fetch(`${url}/storage/v1/bucket/${encodeURIComponent(bucket)}`, {
    headers,
  });
  if (!bucketResponse.ok) {
    const detail = await bucketResponse.text();
    throw new Error(
      `Storage bucket "${bucket}" is missing (${bucketResponse.status}). ` +
        `Run the SQL setup file. Detail: ${detail.slice(0, 300)}`,
    );
  }
  const bucketInfo = await bucketResponse.json();
  console.log(
    `Storage OK: bucket=${bucketInfo.name}, public=${bucketInfo.public}, ` +
      `maxBytes=${bucketInfo.file_size_limit}`,
  );

  console.log("Supabase verification passed.");
}

main().catch((error) => {
  console.error(`Verification failed: ${error.message}`);
  process.exitCode = 1;
});
