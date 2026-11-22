import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { translate } from "@/i18n/translate";

import {
  createContactMessage,
  loadApprovedReviews,
  loadCatalog,
  loadProductDetail,
  submitReview,
  subscribeToNewsletter,
} from "@/server/catalog-service";
import { readCustomerSession } from "@/server/auth";
import { readLocale } from "@/server/locale";
import {
  getCustomerSpace,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
} from "@/server/customer-service";
import { findOrderForCustomer, placeOrder } from "@/server/order-service";

function localizeResult<T extends { ok: boolean; error?: string }>(result: T): T {
  if (result.ok || !result.error) return result;
  return { ...result, error: translate(readLocale(), result.error) };
}

function parseInput<S extends z.ZodTypeAny>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new Error(
      translate(
        readLocale(),
        result.error.issues[0]?.message ?? "Something went wrong. Please try again.",
      ),
    );
  }
  return result.data;
}

function localizedValidator<S extends z.ZodTypeAny>(schema: S) {
  return (input: unknown) => parseInput(schema, input);
}

const emailSchema = z.string().trim().email("Enter a valid email address.").max(160);

const lineSchema = z.object({
  slug: z.string().trim().min(1).max(120),
  qty: z.number().int().min(1).max(99),
});

const customerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required.").max(60),
  lastName: z.string().trim().min(1, "Last name is required.").max(60),
  email: emailSchema,
  phone: z.string().trim().min(6, "Enter a phone number.").max(30),
  address: z.string().trim().min(5, "Enter a delivery address.").max(200),
  city: z.string().trim().min(2, "Enter your city.").max(80),
  postalCode: z.string().trim().max(20).optional().default(""),
  notes: z.string().trim().max(500).optional().default(""),
});

/* ------------------------------------------------------------------ */
/* Catalogue                                                           */
/* ------------------------------------------------------------------ */

export const getStorefront = createServerFn({ method: "GET" }).handler(async () =>
  loadCatalog(),
);

export const getProductPage = createServerFn({ method: "GET" })
  .validator((input: unknown) =>
    parseInput(z.object({ slug: z.string().trim().min(1) }), input),
  )
  .handler(async ({ data }) => loadProductDetail(data.slug));

export const getPublishedReviews = createServerFn({ method: "GET" }).handler(async () =>
  loadApprovedReviews(),
);

/* ------------------------------------------------------------------ */
/* Checkout                                                            */
/* ------------------------------------------------------------------ */

export const placeOrderFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z
      .object({
        lines: z.array(lineSchema).min(1, "Your cart is empty.").max(50),
        customer: customerSchema,
        // Cash on delivery is the only accepted method. Old clients may still
        // send `card`; it is ignored and never persisted.
        paymentMethod: z.enum(["cod", "card"]).optional().default("cod"),
      })
  ))
  .handler(async ({ data }) => {
    const [session, locale] = await Promise.all([readCustomerSession(), Promise.resolve(readLocale())]);
    return placeOrder({
      lines: data.lines,
      customer: data.customer,
      customerId: session?.cid ?? null,
      locale,
    });
  });

export const trackOrderFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z
      .object({
        number: z.string().trim().min(4, "Enter your order number.").max(40),
        email: emailSchema,
      })
  ))
  .handler(async ({ data }) => {
    const order = await findOrderForCustomer(data.number, data.email);
    return { order };
  });

/* ------------------------------------------------------------------ */
/* Reviews, newsletter, contact                                        */
/* ------------------------------------------------------------------ */

export const submitReviewFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z
      .object({
        productSlug: z.string().trim().min(1).max(120),
        author: z.string().trim().min(2, "Tell us your name.").max(80),
        city: z.string().trim().max(80).optional().default(""),
        rating: z.number().int().min(1).max(5),
        text: z.string().trim().min(10, "Please write at least a few words.").max(1200),
      })
  ))
  .handler(async ({ data }) => localizeResult(await submitReview(data)));

export const subscribeFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z
      .object({
        email: emailSchema,
        source: z.string().trim().max(40).optional().default("website"),
      })
  ))
  .handler(async ({ data }) => subscribeToNewsletter(data.email, data.source));

export const contactFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z
      .object({
        name: z.string().trim().min(2, "Tell us your name.").max(80),
        email: emailSchema,
        subject: z.string().trim().max(120).optional().default("Website enquiry"),
        body: z.string().trim().min(5, "Please tell us a little more.").max(4000),
      })
  ))
  .handler(async ({ data }) => localizeResult(await createContactMessage(data)));

/* ------------------------------------------------------------------ */
/* Customer accounts                                                   */
/* ------------------------------------------------------------------ */

export const customerMeFn = createServerFn({ method: "GET" }).handler(async () =>
  getCustomerSpace(),
);

export const customerLoginFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z
      .object({
        email: emailSchema,
        password: z.string().min(1, "Enter your password.").max(200),
      })
  ))
  .handler(async ({ data }) => localizeResult(await loginCustomer(data.email, data.password)));

export const customerRegisterFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z
      .object({
        name: z.string().trim().min(2, "Enter your full name.").max(80),
        email: emailSchema,
        phone: z.string().trim().max(30).optional().default(""),
        city: z.string().trim().max(80).optional().default(""),
        password: z.string().min(8, "Use at least 8 characters.").max(200),
      })
  ))
  .handler(async ({ data }) => localizeResult(await registerCustomer(data)));

export const customerLogoutFn = createServerFn({ method: "POST" }).handler(async () =>
  logoutCustomer(),
);
