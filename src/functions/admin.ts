import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { translate } from "@/i18n/translate";
import { readLocale } from "@/server/locale";

import {
  adminCredentialsAreDefault,
  clientKey,
  clearAttempts,
  endAdminSession,
  isRateLimited,
  readAdminSession,
  recordFailedAttempt,
  requireAdmin,
  startAdminSession,
  verifyAdminCredentials,
} from "@/server/auth";
import {
  changeOrderStatus,
  createProduct,
  deleteMessage,
  deleteProduct,
  duplicateProduct,
  exportData,
  getAdminOrder,
  getSettings,
  listAdminOrders,
  listAdminProducts,
  listAdminReviews,
  listCustomers,
  listMessages,
  listSubscribers,
  resetDemoData,
  setMessageStatus,
  setOrderPayment,
  setProductStatus,
  setProductStock,
  setReviewStatus,
  updateOrderDetails,
  updateProduct,
  updateSettings,
  type AdminOrderFilters,
  type StoreSettingsPatch,
  type ProductInput,
  type ProductListFilters,
} from "@/server/admin-service";
import {
  createCategory,
  deleteCategory,
  listAdminCategories,
  moveCategory,
  setCategoryFeatured,
  setCategoryOrder,
  setCategoryStatus,
  updateCategory,
  type CategoryInput,
  type CategoryListFilters,
} from "@/server/category-service";
import { getAdminOverview } from "@/server/analytics";

const statusSchema = z.enum([
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
]);

/** Categories are admin-managed records; existence is checked in the service. */
const categorySchema = z.string().trim().min(1, "Choose a valid category.").max(120);

const productStatusSchema = z.enum(["active", "draft", "archived"]);

const productTranslationSchema = z.object({
  name: z.string().trim().max(120),
  short: z.string().trim().max(200),
  description: z.string().trim().max(4000),
  ingredients: z.array(z.string().trim().max(80)).max(30),
  benefits: z.array(z.string().trim().max(80)).max(30),
  size: z.string().trim().max(40),
});

const productI18nSchema = z
  .object({
    ar: productTranslationSchema.optional(),
    fr: productTranslationSchema.optional(),
  })
  .default({});

const categoryTranslationSchema = z.object({
  name: z.string().trim().max(120),
  blurb: z.string().trim().max(300),
});

const categoryI18nSchema = z
  .object({
    en: categoryTranslationSchema.optional(),
    ar: categoryTranslationSchema.optional(),
    fr: categoryTranslationSchema.optional(),
  })
  .default({});

const categoryInputSchema = z.object({
  name: z.string().trim().min(1, "A category name is required.").max(120),
  slug: z
    .string()
    .trim()
    .min(1, "A slug is required.")
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "The slug can only contain lowercase letters, numbers and single hyphens."),
  blurb: z.string().trim().max(300).default(""),
  image: z
    .string()
    .trim()
    .min(1, "Upload a category image.")
    .max(10_000_000, "The image must be 5 MB or smaller."),
  i18n: categoryI18nSchema,
  parentId: z.string().trim().min(1).max(120).nullable().default(null),
  active: z.boolean().default(true),
  featured: z.boolean().default(false),
  displayOrder: z.number().int().min(0).max(10_000).default(0),
  seoTitle: z.string().trim().max(160).default(""),
  seoDescription: z.string().trim().max(300).default(""),
});

const productInputSchema = z.object({
  name: z.string().trim().min(1, "A product name is required.").max(120),
  slug: z.string().trim().min(1, "A slug is required.").max(120),
  category: categorySchema,
  price: z.number().finite().min(0).max(100_000),
  compareAtPrice: z.number().finite().min(0).max(100_000).nullable(),
  image: z
    .string()
    .trim()
    .min(1, "Upload a product image.")
    .max(10_000_000, "The image must be 5 MB or smaller."),
  short: z.string().trim().max(200).default(""),
  description: z.string().trim().max(4000).default(""),
  ingredients: z.array(z.string().trim().max(80)).max(30).default([]),
  benefits: z.array(z.string().trim().max(80)).max(30).default([]),
  size: z.string().trim().max(40).default(""),
  tags: z.array(z.enum(["bestseller", "new"])).max(2).default([]),
  promoEligible: z.boolean().default(false),
  stock: z.number().int().min(0).max(100_000),
  lowStockThreshold: z.number().int().min(0).max(100_000).default(12),
  status: productStatusSchema.default("active"),
  visible: z.boolean().default(true),
  featured: z.boolean().default(false),
  i18n: productI18nSchema,
});

const settingsPatchSchema = z
  .object({
    currency: z.literal("TND").optional(),
    promoRate: z.number().min(0).max(0.9).optional(),
    deliveryFee: z.number().min(0).max(1000).optional(),
    freeDelivery: z.boolean().optional(),
    addOnSlug: z.string().max(120).optional(),
    announcement: z.string().max(200).optional(),
    supportEmail: z.string().email().max(160).optional(),
    supportPhone: z.string().max(40).optional(),
    lowStockThreshold: z.number().int().min(0).max(1000).optional(),
    storeOpen: z.boolean().optional(),
  })
  .strict();

/** Server errors are stored in English source form and translated on response. */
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

/* ------------------------------------------------------------------ */
/* Authentication                                                      */
/* ------------------------------------------------------------------ */

export const adminLoginInfo = createServerFn({ method: "GET" }).handler(async () => {
  const defaults = adminCredentialsAreDefault();
  return {
    email: defaults ? "admin@veloura.tn" : "Use the ADMIN_EMAIL environment variable",
    password: defaults ? "veloura2026" : null,
    usingDefaults: defaults,
  };
});

export const adminLoginFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z
      .object({
        email: z.string().trim().min(1, "Enter your email.").max(160),
        password: z.string().min(1, "Enter your password.").max(200),
      })
  ))
  .handler(async ({ data }) => {
    const key = clientKey("admin-login");
    if (isRateLimited(key)) {
      return {
        ok: false as const,
        error: translate(readLocale(), "Too many attempts. Wait ten minutes and try again."),
      };
    }
    if (!verifyAdminCredentials(data.email, data.password)) {
      recordFailedAttempt(key);
      return {
        ok: false as const,
        error: translate(readLocale(), "Those credentials do not match our records."),
      };
    }
    clearAttempts(key);
    await startAdminSession(data.email);
    return { ok: true as const };
  });

export const adminLogoutFn = createServerFn({ method: "POST" }).handler(async () => {
  endAdminSession();
  return { ok: true as const };
});

export const adminSessionFn = createServerFn({ method: "GET" }).handler(async () => {
  const session = await readAdminSession();
  return session ? { email: session.email } : null;
});

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

export const adminOverviewFn = createServerFn({ method: "GET" })
  .validator(localizedValidator(
    z.object({ range: z.union([z.literal(7), z.literal(30), z.literal(90)]).default(30) })
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return getAdminOverview(data.range);
  });

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

const orderFiltersSchema = z.object({
  status: z.union([statusSchema, z.literal("all")]).default("all"),
  q: z.string().max(160).default(""),
  range: z.union([z.literal(0), z.literal(7), z.literal(30), z.literal(90)]).default(0),
  page: z.number().int().min(1).max(10_000).default(1),
  pageSize: z.number().int().min(5).max(100).default(12),
  sort: z.enum(["newest", "oldest", "total-desc", "total-asc"]).default("newest"),
});

export const adminOrdersFn = createServerFn({ method: "GET" })
  .validator((input: unknown) => parseInput(orderFiltersSchema, input ?? {}))
  .handler(async ({ data }) => {
    await requireAdmin();
    return listAdminOrders(data as AdminOrderFilters);
  });

export const adminOrderFn = createServerFn({ method: "GET" })
  .validator(localizedValidator(z.object({ id: z.string().min(1).max(120) })))
  .handler(async ({ data }) => {
    await requireAdmin();
    return getAdminOrder(data.id);
  });

export const adminChangeOrderStatusFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z
      .object({
        id: z.string().min(1).max(120),
        status: statusSchema,
        note: z.string().max(400).optional().default(""),
      }),
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await changeOrderStatus(data.id, data.status, data.note));
  });

export const adminSetPaymentFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z.object({ id: z.string().min(1).max(120), paid: z.boolean() })
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await setOrderPayment(data.id, data.paid));
  });

export const adminUpdateOrderFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z
      .object({
        id: z.string().min(1).max(120),
        internalNote: z.string().max(2000).default(""),
        trackingNumber: z.string().max(60).default(""),
      })
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await updateOrderDetails(data.id, {
      internalNote: data.internalNote,
      trackingNumber: data.trackingNumber,
    }));
  });

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

export const adminProductsFn = createServerFn({ method: "GET" })
  .validator(localizedValidator(
    z
      .object({
        q: z.string().max(160).default(""),
        category: z.union([categorySchema, z.literal("all")]).default("all"),
        status: z.union([productStatusSchema, z.literal("all")]).default("all"),
        sort: z
          .enum(["updated", "name", "price-asc", "price-desc", "stock-asc"])
          .default("updated"),
        lowStockOnly: z.boolean().default(false),
      })
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return listAdminProducts(data as ProductListFilters);
  });

export const adminCreateProductFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(productInputSchema))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await createProduct(data as ProductInput));
  });

export const adminUpdateProductFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z.object({ id: z.string().min(1).max(120), input: productInputSchema }),
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await updateProduct(data.id, data.input as ProductInput));
  });

export const adminDuplicateProductFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(z.object({ id: z.string().min(1).max(120) })))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await duplicateProduct(data.id));
  });

export const adminDeleteProductFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(z.object({ id: z.string().min(1).max(120) })))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await deleteProduct(data.id));
  });

export const adminSetStockFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z.object({ id: z.string().min(1).max(120), stock: z.number().int().min(0).max(100_000) }),
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await setProductStock(data.id, data.stock));
  });

export const adminSetProductStatusFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z.object({ id: z.string().min(1).max(120), status: productStatusSchema })
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await setProductStatus(data.id, data.status));
  });

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

export const adminCategoriesFn = createServerFn({ method: "GET" })
  .validator(localizedValidator(
    z
      .object({
        q: z.string().max(160).default(""),
        status: z.enum(["all", "active", "inactive"]).default("all"),
        parent: z.enum(["all", "top", "child"]).default("all"),
        featured: z.enum(["all", "featured", "standard"]).default("all"),
        sort: z.enum(["order", "name", "newest", "products"]).default("order"),
        page: z.number().int().min(1).max(1000).default(1),
        pageSize: z.number().int().min(1).max(100).default(10),
      })
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return listAdminCategories(data as CategoryListFilters);
  });

export const adminCreateCategoryFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(categoryInputSchema))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await createCategory(data as CategoryInput));
  });

export const adminUpdateCategoryFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z.object({ id: z.string().trim().min(1).max(120), input: categoryInputSchema }),
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await updateCategory(data.id, data.input as CategoryInput));
  });

export const adminDeleteCategoryFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z.object({
      id: z.string().trim().min(1).max(120),
      reassignProductsTo: z.string().trim().min(1).max(120).nullable().optional(),
      reassignChildrenTo: z.string().trim().min(1).max(120).nullable().optional(),
    }),
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await deleteCategory(data.id, data));
  });

export const adminSetCategoryStatusFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z.object({ id: z.string().trim().min(1).max(120), active: z.boolean() }),
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await setCategoryStatus(data.id, data.active));
  });

export const adminSetCategoryFeaturedFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z.object({ id: z.string().trim().min(1).max(120), featured: z.boolean() }),
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await setCategoryFeatured(data.id, data.featured));
  });

export const adminSetCategoryOrderFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z.object({
      id: z.string().trim().min(1).max(120),
      displayOrder: z.number().int().min(0).max(10_000),
    }),
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await setCategoryOrder(data.id, data.displayOrder));
  });

export const adminMoveCategoryFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z.object({ id: z.string().trim().min(1).max(120), direction: z.union([z.literal(-1), z.literal(1)]) }),
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await moveCategory(data.id, data.direction));
  });

/* ------------------------------------------------------------------ */
/* Customers, messages, reviews                                        */
/* ------------------------------------------------------------------ */

export const adminCustomersFn = createServerFn({ method: "GET" })
  .validator(localizedValidator(
    z.object({ q: z.string().max(160).default("") })
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return listCustomers(data.q);
  });

export const adminMessagesFn = createServerFn({ method: "GET" })
  .validator(localizedValidator(
    z
      .object({ status: z.enum(["all", "new", "read", "archived"]).default("all") })
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return listMessages(data.status);
  });

export const adminSetMessageStatusFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z
      .object({
        id: z.string().min(1).max(120),
        status: z.enum(["new", "read", "archived"]),
      })
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await setMessageStatus(data.id, data.status));
  });

export const adminDeleteMessageFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(z.object({ id: z.string().min(1).max(120) })))
  .handler(async ({ data }) => {
    await requireAdmin();
    return deleteMessage(data.id);
  });

export const adminReviewsFn = createServerFn({ method: "GET" })
  .validator(localizedValidator(
    z.object({ status: z.enum(["all", "pending", "approved", "rejected"]).default("all") }),
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return listAdminReviews(data.status);
  });

export const adminSetReviewStatusFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(
    z
      .object({
        id: z.string().min(1).max(120),
        status: z.enum(["pending", "approved", "rejected"]),
      })
  ))
  .handler(async ({ data }) => {
    await requireAdmin();
    return localizeResult(await setReviewStatus(data.id, data.status));
  });

export const adminSubscribersFn = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  return listSubscribers();
});

/* ------------------------------------------------------------------ */
/* Settings & data                                                     */
/* ------------------------------------------------------------------ */

export const adminSettingsFn = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  return getSettings();
});

export const adminUpdateSettingsFn = createServerFn({ method: "POST" })
  .validator(localizedValidator(settingsPatchSchema))
  .handler(async ({ data }) => {
    await requireAdmin();
    return updateSettings(data as StoreSettingsPatch);
  });

export const adminExportFn = createServerFn({ method: "POST" }).handler(async () => {
  await requireAdmin();
  return exportData();
});

export const adminResetFn = createServerFn({ method: "POST" }).handler(async () => {
  await requireAdmin();
  return resetDemoData();
});
