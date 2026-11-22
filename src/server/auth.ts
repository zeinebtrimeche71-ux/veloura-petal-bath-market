import {
  deleteCookie,
  getCookie,
  getRequestIP,
  setCookie,
} from "@tanstack/react-start/server";

/**
 * Session + credential handling for the admin dashboard and customer accounts.
 *
 * Sessions are stateless signed tokens stored in http-only cookies, so they
 * work on serverless runtimes without a session table. Passwords are hashed
 * with PBKDF2-SHA256 (Web Crypto) and never leave the server.
 */

const ADMIN_COOKIE = "veloura_admin";
const CUSTOMER_COOKIE = "veloura_customer";
const SESSION_TTL_SECONDS = 60 * 60 * 8;
const CUSTOMER_TTL_SECONDS = 60 * 60 * 24 * 30;

const encoder = new TextEncoder();

function readEnv(name: string): string | undefined {
  try {
    if (typeof process !== "undefined" && process.env) return process.env[name];
  } catch {
    // Edge runtimes can expose a restricted process object.
  }
  return undefined;
}

const SESSION_SECRET = readEnv("SESSION_SECRET") ?? "veloura-dev-secret-change-me";
const ADMIN_EMAIL = (readEnv("ADMIN_EMAIL") ?? "admin@veloura.tn").toLowerCase();
const ADMIN_PASSWORD = readEnv("ADMIN_PASSWORD") ?? "veloura2026";
const IS_PRODUCTION = readEnv("NODE_ENV") === "production";

export const adminCredentialsAreDefault = () => !readEnv("ADMIN_PASSWORD");

/* ------------------------------------------------------------------ */
/* Encoding helpers                                                    */
/* ------------------------------------------------------------------ */

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let index = 0; index < a.length; index += 1) {
    mismatch |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return mismatch === 0;
}

async function sign(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return toBase64Url(new Uint8Array(signature));
}

async function createToken(data: Record<string, unknown>): Promise<string> {
  const payload = toBase64Url(encoder.encode(JSON.stringify(data)));
  return `${payload}.${await sign(payload)}`;
}

async function readToken<T extends { exp: number }>(token: string | undefined): Promise<T | null> {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = await sign(payload);
  if (!constantTimeEqual(signature, expected)) return null;
  try {
    const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as T;
    if (!decoded || typeof decoded.exp !== "number" || decoded.exp * 1000 < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: IS_PRODUCTION,
    maxAge,
  };
}

/* ------------------------------------------------------------------ */
/* Admin                                                               */
/* ------------------------------------------------------------------ */

export type AdminSession = { email: string; exp: number };

export function verifyAdminCredentials(email: string, password: string): boolean {
  const emailMatches = constantTimeEqual(email.trim().toLowerCase(), ADMIN_EMAIL);
  const passwordMatches = constantTimeEqual(password, ADMIN_PASSWORD);
  return emailMatches && passwordMatches;
}

export async function startAdminSession(email: string): Promise<void> {
  const token = await createToken({
    email: email.toLowerCase(),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  });
  setCookie(ADMIN_COOKIE, token, cookieOptions(SESSION_TTL_SECONDS));
}

export async function readAdminSession(): Promise<AdminSession | null> {
  try {
    return await readToken<AdminSession>(getCookie(ADMIN_COOKIE));
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<AdminSession> {
  const session = await readAdminSession();
  if (!session) throw new Error("UNAUTHORIZED");
  return session;
}

export function endAdminSession(): void {
  deleteCookie(ADMIN_COOKIE, cookieOptions(0));
}

/* ------------------------------------------------------------------ */
/* Customer sessions                                                   */
/* ------------------------------------------------------------------ */

export type CustomerSession = { cid: string; exp: number };

export async function startCustomerSession(customerId: string): Promise<void> {
  const token = await createToken({
    cid: customerId,
    exp: Math.floor(Date.now() / 1000) + CUSTOMER_TTL_SECONDS,
  });
  setCookie(CUSTOMER_COOKIE, token, cookieOptions(CUSTOMER_TTL_SECONDS));
}

export async function readCustomerSession(): Promise<CustomerSession | null> {
  try {
    return await readToken<CustomerSession>(getCookie(CUSTOMER_COOKIE));
  } catch {
    return null;
  }
}

export function endCustomerSession(): void {
  deleteCookie(CUSTOMER_COOKIE, cookieOptions(0));
}

/* ------------------------------------------------------------------ */
/* Password hashing                                                    */
/* ------------------------------------------------------------------ */

const PBKDF2_ITERATIONS = 60_000;

export async function hashPassword(
  password: string,
  salt?: string,
): Promise<{ hash: string; salt: string }> {
  const saltBytes = salt ? fromBase64Url(salt) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes as BufferSource, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return {
    hash: toBase64Url(new Uint8Array(bits)),
    salt: toBase64Url(saltBytes),
  };
}

export async function verifyPassword(
  password: string,
  salt: string,
  expectedHash: string,
): Promise<boolean> {
  const { hash } = await hashPassword(password, salt);
  return constantTimeEqual(hash, expectedHash);
}

/* ------------------------------------------------------------------ */
/* Login throttling                                                    */
/* ------------------------------------------------------------------ */

type Attempt = { count: number; firstAt: number };
const attempts = new Map<string, Attempt>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;

export function clientKey(scope: string): string {
  let ip = "unknown";
  try {
    ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
  } catch {
    // No request context (e.g. a unit test).
  }
  return `${scope}:${ip}`;
}

export function isRateLimited(key: string): boolean {
  const attempt = attempts.get(key);
  if (!attempt) return false;
  if (Date.now() - attempt.firstAt > WINDOW_MS) {
    attempts.delete(key);
    return false;
  }
  return attempt.count >= MAX_ATTEMPTS;
}

export function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const attempt = attempts.get(key);
  if (!attempt || now - attempt.firstAt > WINDOW_MS) {
    attempts.set(key, { count: 1, firstAt: now });
    return;
  }
  attempt.count += 1;
}

export function clearAttempts(key: string): void {
  attempts.delete(key);
}
