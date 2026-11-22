import type { CustomerAccount, PublicOrder } from "@/lib/catalog-types";
import {
  endCustomerSession,
  hashPassword,
  readCustomerSession,
  startCustomerSession,
  verifyPassword,
} from "./auth";
import { makeId } from "./db";
import { listOrdersForCustomer } from "./order-service";
import { commit, getDb } from "./store";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function toAccount(record: {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  createdAt: string;
  lastLoginAt: string | null;
}): CustomerAccount {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    phone: record.phone,
    city: record.city,
    createdAt: record.createdAt,
    lastLoginAt: record.lastLoginAt,
  };
}

export type AuthResult =
  | { ok: true; customer: CustomerAccount }
  | { ok: false; error: string };

export type RegisterInput = {
  name: string;
  email: string;
  phone: string;
  city: string;
  password: string;
};

export async function registerCustomer(input: RegisterInput): Promise<AuthResult> {
  const db = await getDb();
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (name.length < 2) return { ok: false, error: "Please enter your full name." };
  if (!EMAIL_PATTERN.test(email)) return { ok: false, error: "Enter a valid email address." };
  if (input.password.length < 8) {
    return { ok: false, error: "Choose a password with at least 8 characters." };
  }
  if (db.customers.some((customer) => customer.email === email)) {
    return { ok: false, error: "An account already exists with this email. Sign in instead." };
  }

  const { hash, salt } = await hashPassword(input.password);
  const now = new Date().toISOString();
  const record = {
    id: makeId("cus"),
    name: name.slice(0, 80),
    email,
    phone: input.phone.trim().slice(0, 30),
    city: input.city.trim().slice(0, 80),
    createdAt: now,
    lastLoginAt: now,
    passwordHash: hash,
    salt,
  };
  db.customers.push(record);
  await commit(db);
  await startCustomerSession(record.id);
  return { ok: true, customer: toAccount(record) };
}

export async function loginCustomer(email: string, password: string): Promise<AuthResult> {
  const db = await getDb();
  const normalized = email.trim().toLowerCase();
  const record = db.customers.find((customer) => customer.email === normalized);
  if (!record) return { ok: false, error: "No account found with this email." };
  const valid = await verifyPassword(password, record.salt, record.passwordHash);
  if (!valid) return { ok: false, error: "That password does not match our records." };
  record.lastLoginAt = new Date().toISOString();
  await commit(db);
  await startCustomerSession(record.id);
  return { ok: true, customer: toAccount(record) };
}

export type CustomerSpace = {
  customer: CustomerAccount;
  orders: PublicOrder[];
};

export async function getCustomerSpace(): Promise<CustomerSpace | null> {
  const session = await readCustomerSession();
  if (!session) return null;
  const db = await getDb();
  const record = db.customers.find((customer) => customer.id === session.cid);
  if (!record) return null;
  const orders = await listOrdersForCustomer(record.id, record.email);
  return { customer: toAccount(record), orders };
}

export function logoutCustomer(): { ok: true } {
  endCustomerSession();
  return { ok: true };
}
