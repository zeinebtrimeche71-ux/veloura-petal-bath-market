import { queryOptions } from "@tanstack/react-query";

import {
  customerMeFn,
  getProductPage,
  getPublishedReviews,
  getStorefront,
} from "@/functions/storefront";

export const queryKeys = {
  storefront: ["storefront"] as const,
  product: (slug: string) => ["product", slug] as const,
  reviews: ["reviews", "published"] as const,
  customer: ["customer", "me"] as const,
  admin: {
    session: ["admin", "session"] as const,
    overview: (range: number) => ["admin", "overview", range] as const,
    orders: (filters: Record<string, unknown>) => ["admin", "orders", filters] as const,
    order: (id: string) => ["admin", "order", id] as const,
    products: (filters: Record<string, unknown>) => ["admin", "products", filters] as const,
    categories: (filters: Record<string, unknown>) => ["admin", "categories", filters] as const,
    customers: (q: string) => ["admin", "customers", q] as const,
    messages: (status: string) => ["admin", "messages", status] as const,
    reviews: (status: string) => ["admin", "reviews", status] as const,
    subscribers: ["admin", "subscribers"] as const,
    settings: ["admin", "settings"] as const,
  },
};

export const storefrontQuery = queryOptions({
  queryKey: queryKeys.storefront,
  queryFn: () => getStorefront(),
  staleTime: 30_000,
});

export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: queryKeys.product(slug),
    queryFn: () => getProductPage({ data: { slug } }),
    staleTime: 30_000,
  });

export const publishedReviewsQuery = queryOptions({
  queryKey: queryKeys.reviews,
  queryFn: () => getPublishedReviews(),
  staleTime: 60_000,
});

export const customerQuery = queryOptions({
  queryKey: queryKeys.customer,
  queryFn: () => customerMeFn(),
  staleTime: 0,
});
