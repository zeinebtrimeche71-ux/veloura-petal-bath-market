import type { Order, OrderStatus, Product } from "@/lib/catalog-types";
import { getDb } from "./store";

export type SeriesPoint = { date: string; label: string; revenue: number; orders: number };
export type StatusSlice = { status: OrderStatus; count: number; total: number };
export type TopProduct = { slug: string; name: string; image: string; units: number; revenue: number };

export type AdminOverview = {
  range: number;
  revenue: number;
  orders: number;
  aov: number;
  units: number;
  discount: number;
  revenueDelta: number;
  ordersDelta: number;
  aovDelta: number;
  unitsDelta: number;
  series: SeriesPoint[];
  statusBreakdown: StatusSlice[];
  topProducts: TopProduct[];
  lowStock: Product[];
  recentOrders: Order[];
  newMessages: number;
  pendingReviews: number;
  subscribers: number;
  customers: number;
  repeatRate: number;
  pendingOrders: number;
  averageRating: number;
};

const DAY = 86_400_000;
const VOID_STATUSES: OrderStatus[] = ["cancelled", "refunded"];

const dayKey = (date: Date) => date.toISOString().slice(0, 10);

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setUTCHours(0, 0, 0, 0);
  return copy;
}

function ratio(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 1 : 0;
  return (current - previous) / previous;
}

function summarize(orders: Order[]) {
  const live = orders.filter((order) => !VOID_STATUSES.includes(order.status));
  const revenue = live.reduce((sum, order) => sum + order.total, 0);
  const units = live.reduce(
    (sum, order) => sum + order.items.reduce((count, item) => count + item.qty, 0),
    0,
  );
  const discount = live.reduce((sum, order) => sum + order.discount, 0);
  return {
    revenue: Math.round(revenue * 1000) / 1000,
    orders: live.length,
    aov: live.length ? Math.round((revenue / live.length) * 1000) / 1000 : 0,
    units,
    discount: Math.round(discount * 1000) / 1000,
  };
}

export async function getAdminOverview(range = 30): Promise<AdminOverview> {
  const db = await getDb();
  const days = [7, 30, 90].includes(range) ? range : 30;
  const now = new Date();
  const currentStart = startOfDay(new Date(now.getTime() - (days - 1) * DAY));
  const previousStart = startOfDay(new Date(currentStart.getTime() - days * DAY));

  const currentOrders = db.orders.filter(
    (order) => new Date(order.createdAt).getTime() >= currentStart.getTime(),
  );
  const previousOrders = db.orders.filter((order) => {
    const created = new Date(order.createdAt).getTime();
    return created >= previousStart.getTime() && created < currentStart.getTime();
  });

  const current = summarize(currentOrders);
  const previous = summarize(previousOrders);

  // Daily series, including days with no orders.
  const series: SeriesPoint[] = [];
  for (let index = 0; index < days; index += 1) {
    const date = new Date(currentStart.getTime() + index * DAY);
    const key = dayKey(date);
    const dayOrders = currentOrders.filter((order) => order.createdAt.slice(0, 10) === key);
    const daySummary = summarize(dayOrders);
    series.push({
      date: key,
      label: date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" }),
      revenue: daySummary.revenue,
      orders: daySummary.orders,
    });
  }

  const statusOrder: OrderStatus[] = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
  ];
  const statusBreakdown = statusOrder
    .map((status) => {
      const rows = currentOrders.filter((order) => order.status === status);
      return {
        status,
        count: rows.length,
        total: Math.round(rows.reduce((sum, order) => sum + order.total, 0) * 1000) / 1000,
      };
    })
    .filter((slice) => slice.count > 0);

  const productTotals = new Map<string, TopProduct>();
  for (const order of currentOrders) {
    if (VOID_STATUSES.includes(order.status)) continue;
    for (const item of order.items) {
      const existing = productTotals.get(item.slug) ?? {
        slug: item.slug,
        name: item.name,
        image: item.image,
        units: 0,
        revenue: 0,
      };
      existing.units += item.qty;
      existing.revenue = Math.round((existing.revenue + item.lineTotal) * 1000) / 1000;
      productTotals.set(item.slug, existing);
    }
  }
  const topProducts = [...productTotals.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const lowStock = db.products
    .filter(
      (product) =>
        product.status === "active" && product.stock <= product.lowStockThreshold,
    )
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 6);

  const uniqueCustomers = new Map<string, number>();
  for (const order of db.orders) {
    if (VOID_STATUSES.includes(order.status)) continue;
    uniqueCustomers.set(
      order.customer.email,
      (uniqueCustomers.get(order.customer.email) ?? 0) + 1,
    );
  }
  const repeatCustomers = [...uniqueCustomers.values()].filter((count) => count > 1).length;

  const approvedReviews = db.reviews.filter((review) => review.status === "approved");
  const averageRating = approvedReviews.length
    ? Math.round(
        (approvedReviews.reduce((sum, review) => sum + review.rating, 0) /
          approvedReviews.length) *
          10,
      ) / 10
    : 0;

  return {
    range: days,
    revenue: current.revenue,
    orders: current.orders,
    aov: current.aov,
    units: current.units,
    discount: current.discount,
    revenueDelta: ratio(current.revenue, previous.revenue),
    ordersDelta: ratio(current.orders, previous.orders),
    aovDelta: ratio(current.aov, previous.aov),
    unitsDelta: ratio(current.units, previous.units),
    series,
    statusBreakdown,
    topProducts,
    lowStock,
    recentOrders: [...db.orders]
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 8),
    newMessages: db.messages.filter((message) => message.status === "new").length,
    pendingReviews: db.reviews.filter((review) => review.status === "pending").length,
    subscribers: db.subscribers.length,
    customers: uniqueCustomers.size,
    repeatRate: uniqueCustomers.size ? repeatCustomers / uniqueCustomers.size : 0,
    pendingOrders: db.orders.filter((order) => order.status === "pending").length,
    averageRating,
  };
}
