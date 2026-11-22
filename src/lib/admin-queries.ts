import { queryOptions } from "@tanstack/react-query";

import { queryKeys } from "./queries";
import {
  adminCategoriesFn,
  adminCustomersFn,
  adminMessagesFn,
  adminOrderFn,
  adminOrdersFn,
  adminOverviewFn,
  adminProductsFn,
  adminReviewsFn,
  adminSettingsFn,
  adminSubscribersFn,
} from "@/functions/admin";
import type { Category, OrderStatus, ProductStatus } from "./catalog-types";

export type OrderFilters = {
  status: OrderStatus | "all";
  q: string;
  range: 0 | 7 | 30 | 90;
  page: number;
  pageSize: number;
  sort: "newest" | "oldest" | "total-desc" | "total-asc";
};

export type ProductFilters = {
  q: string;
  category: Category | "all";
  status: ProductStatus | "all";
  sort: "updated" | "name" | "price-asc" | "price-desc" | "stock-asc";
  lowStockOnly: boolean;
};

export type CategoryFilters = {
  q: string;
  status: "all" | "active" | "inactive";
  parent: "all" | "top" | "child";
  featured: "all" | "featured" | "standard";
  sort: "order" | "name" | "newest" | "products";
  page: number;
  pageSize: number;
};

export const adminCategoriesQuery = (filters: CategoryFilters) =>
  queryOptions({
    queryKey: queryKeys.admin.categories(filters),
    queryFn: () => adminCategoriesFn({ data: filters }),
    staleTime: 20_000,
  });

export const adminOverviewQuery = (range: 7 | 30 | 90) =>
  queryOptions({
    queryKey: queryKeys.admin.overview(range),
    queryFn: () => adminOverviewFn({ data: { range } }),
    staleTime: 20_000,
  });

export const adminOrdersQuery = (filters: OrderFilters) =>
  queryOptions({
    queryKey: queryKeys.admin.orders(filters as unknown as Record<string, unknown>),
    queryFn: () => adminOrdersFn({ data: filters }),
    staleTime: 10_000,
  });

export const adminOrderQuery = (id: string) =>
  queryOptions({
    queryKey: queryKeys.admin.order(id),
    queryFn: () => adminOrderFn({ data: { id } }),
    staleTime: 5_000,
  });

export const adminProductsQuery = (filters: ProductFilters) =>
  queryOptions({
    queryKey: queryKeys.admin.products(filters as unknown as Record<string, unknown>),
    queryFn: () => adminProductsFn({ data: filters }),
    staleTime: 10_000,
  });

export const adminCustomersQuery = (q: string) =>
  queryOptions({
    queryKey: queryKeys.admin.customers(q),
    queryFn: () => adminCustomersFn({ data: { q } }),
    staleTime: 15_000,
  });

export const adminMessagesQuery = (status: "all" | "new" | "read" | "archived") =>
  queryOptions({
    queryKey: queryKeys.admin.messages(status),
    queryFn: () => adminMessagesFn({ data: { status } }),
    staleTime: 10_000,
  });

export const adminReviewsQuery = (status: "all" | "pending" | "approved" | "rejected") =>
  queryOptions({
    queryKey: queryKeys.admin.reviews(status),
    queryFn: () => adminReviewsFn({ data: { status } }),
    staleTime: 10_000,
  });

export const adminSettingsQuery = queryOptions({
  queryKey: queryKeys.admin.settings,
  queryFn: () => adminSettingsFn(),
  staleTime: 30_000,
});

export const adminSubscribersQuery = queryOptions({
  queryKey: queryKeys.admin.subscribers,
  queryFn: () => adminSubscribersFn(),
  staleTime: 30_000,
});
