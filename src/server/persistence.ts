import type { Database } from "./db";

/**
 * Optional local persistence.
 *
 * The storefront runs on a serverless-friendly runtime where a real database is
 * not available yet. In development we mirror the in-memory store to
 * `.data/veloura.json` so orders and admin edits survive a restart. On a
 * runtime without the Node filesystem the adapter is a no-op and the store
 * falls back to a seeded in-memory database.
 *
 * Swapping this file for Postgres (Lovable Cloud) or D1 only requires
 * implementing `readSnapshot` / `persistSnapshot` against that database — no
 * service or UI code has to change.
 */

const runtime = globalThis as typeof globalThis & {
  __velouraFileWrite?: Promise<void>;
};

function hasNodeFs(): boolean {
  return typeof process !== "undefined" && Boolean(process.versions?.node);
}

async function dataFile() {
  const path = await import(/* @vite-ignore */ "node:path");
  return path.join(process.cwd(), ".data", "veloura.json");
}

export async function readSnapshot(): Promise<Database | null> {
  if (!hasNodeFs()) return null;
  try {
    const fs = await import(/* @vite-ignore */ "node:fs/promises");
    const file = await dataFile();
    const raw = await fs.readFile(file, "utf8");
    const parsed = JSON.parse(raw) as Database;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.products)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function persistSnapshot(db: Database): void {
  if (!hasNodeFs()) return;
  const payload = JSON.stringify(db);
  const previous = runtime.__velouraFileWrite ?? Promise.resolve();
  runtime.__velouraFileWrite = previous
    .catch(() => undefined)
    .then(async () => {
      try {
        const fs = await import(/* @vite-ignore */ "node:fs/promises");
        const file = await dataFile();
        const path = await import(/* @vite-ignore */ "node:path");
        await fs.mkdir(path.dirname(file), { recursive: true });
        await fs.writeFile(file, payload, "utf8");
      } catch {
        // A read-only runtime simply keeps the in-memory snapshot.
      }
    });
}
