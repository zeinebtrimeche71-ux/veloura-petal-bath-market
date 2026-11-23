/**
 * Server-only environment reader.
 *
 * Platform environment variables (Vercel, Cloudflare bindings, Node shell)
 * always win. When running locally under Node 22+, this also loads the
 * gitignored `.env` / `.env.local` files so developers can test Supabase
 * without exporting secrets in the shell.
 *
 * This module must only be imported by server files. It never uses `VITE_`
 * variables and never exposes values to browser code.
 */

const runtime = globalThis as typeof globalThis & {
  __velouraServerEnvLoaded?: boolean | undefined;
};

type ProcessWithEnvFile = {
  env?: Record<string, string | undefined>;
  loadEnvFile?: (path?: string) => void;
};

export function readServerEnv(name: string): string | undefined {
  try {
    if (typeof process === "undefined") return undefined;
    const proc = process as unknown as ProcessWithEnvFile;
    if (!proc.env) return undefined;

    const existing = proc.env[name];
    if (existing !== undefined) return existing;

    // Tests must stay isolated: never pick up a developer's real credentials.
    if (proc.env["VITEST"] === "true" || proc.env["NODE_ENV"] === "test") return undefined;

    if (!runtime.__velouraServerEnvLoaded) {
      runtime.__velouraServerEnvLoaded = true;
      if (typeof proc.loadEnvFile === "function") {
        try {
          proc.loadEnvFile(".env");
        } catch {
          // No .env file, or the runtime does not allow filesystem access.
        }
        try {
          proc.loadEnvFile(".env.local");
        } catch {
          // No .env.local file; platform env vars are still valid.
        }
      }
    }

    return proc.env[name];
  } catch {
    return undefined;
  }
}
