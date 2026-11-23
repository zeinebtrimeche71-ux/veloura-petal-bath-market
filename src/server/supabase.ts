import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Order } from "@/lib/catalog-types";
import type { Line } from "@/lib/pricing";

import type { Database } from "./db";
import { readServerEnv } from "./env";

/**
 * Server-only Supabase adapter.
 *
 * The service-role key is read from platform environment variables (or a local
 * gitignored .env.local). It is never exposed through a `VITE_` prefix, so it
 * cannot reach the browser bundle. When the variables are absent the app keeps
 * using the local snapshot.
 *
 * Data lives in normalized Postgres tables. The RPC functions below reconstruct
 * the application document on read and replace all tables on write, so the
 * existing domain services do not need to know about the relational schema.
 */

export const CATALOGUE_BUCKET = (
  readServerEnv("SUPABASE_STORAGE_BUCKET") || "catalogue-images"
).trim();

export type SupabaseConfig = { url: string; serviceRoleKey: string };

/** Accept both the Project URL and the REST endpoint shown in the dashboard. */
export function normalizeSupabaseUrl(value: string): string {
  return value
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/rest\/v\d+$/i, "");
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const url = normalizeSupabaseUrl(readServerEnv("SUPABASE_URL") || "");
  const serviceRoleKey = (readServerEnv("SUPABASE_SERVICE_ROLE_KEY") || "").trim();
  return url && serviceRoleKey ? { url, serviceRoleKey } : null;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

const globalForSupabase = globalThis as typeof globalThis & {
  __velouraSupabase?: SupabaseClient | undefined;
};

function createServerSupabaseClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config) return null;
  return createClient(config.url, config.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}

// Publishable project settings for the login RPCs. The store uses a separate privileged client.
const VELOURA_URL = "https://janeverxkicrsbkqljjd.supabase.co";
const VELOURA_PUBLISHABLE_KEY = "sb_publishable_spX8i1akVVUQoh8-GTaEyQ_Pxw32oxw";
let adminLoginClient: SupabaseClient | undefined;

export function getAdminLoginClient(): SupabaseClient {
  if (adminLoginClient) return adminLoginClient;
  const url = normalizeSupabaseUrl(readServerEnv("SUPABASE_URL")?.trim() || VELOURA_URL);
  const key = readServerEnv("SUPABASE_PUBLISHABLE_KEY")?.trim() ||
    (url === VELOURA_URL ? VELOURA_PUBLISHABLE_KEY : "");
  if (!key) throw new Error("Set the publishable key for the configured Supabase project.");
  adminLoginClient = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  return adminLoginClient;
}

export function getSupabase(): SupabaseClient | null {
  if (!globalForSupabase.__velouraSupabase) {
    const client = createServerSupabaseClient();
    if (!client) return null;
    globalForSupabase.__velouraSupabase = client;
  }
  return globalForSupabase.__velouraSupabase;
}

function isSnapshot(value: unknown): value is Database {
  return Boolean(
    value &&
    typeof value === "object" &&
    Array.isArray((value as Database).products) &&
    Array.isArray((value as Database).categories),
  );
}

/** Reads the complete application state from the normalized Supabase tables. */
export async function readRemoteDatabase(): Promise<Database | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("veloura_read_state");
  if (error) throw new Error(`Supabase read failed: ${error.message}`);
  return isSnapshot(data) ? data : null;
}

/** Atomically writes the complete application state to the normalized tables. */
export async function writeRemoteDatabase(db: Database): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;

  const { error } = await supabase.rpc("veloura_replace_state", { state: db });
  if (error) throw new Error(`Supabase write failed: ${error.message}`);
}

export type RemoteOrderResult =
  | { ok: true; number: string; invoiceNumber: string }
  | { ok: false; code: "closed" | "empty" | "stock" | "invalid"; product?: string; stock?: number };

export type PlaceOrderPayload = {
  lines: Line[];
  order: Order;
};

/**
 * Places an order in one Postgres transaction. The RPC re-checks stock and
 * decrements it atomically, preventing overselling from concurrent checkouts.
 */
export async function placeOrderRemote(payload: PlaceOrderPayload): Promise<RemoteOrderResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: true, number: "", invoiceNumber: "" };

  const { data, error } = await supabase.rpc("veloura_place_order", { payload });
  if (error) throw new Error(`Supabase order placement failed: ${error.message}`);

  const result = data as RemoteOrderResult | null;
  if (!result || typeof result.ok !== "boolean") return { ok: false, code: "invalid" };
  return result;
}
