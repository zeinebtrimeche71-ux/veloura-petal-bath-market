import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Banknote,
  Boxes,
  CalendarDays,
  CircleDollarSign,
  MessageSquare,
  PackagePlus,
  ShoppingBag,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { T, useI18n } from "@/i18n/I18nProvider";
import {
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/catalog-types";
import { adminOverviewQuery } from "@/lib/admin-queries";
import { formatTND } from "@/lib/products";
import { OrderStatusBadge } from "@/components/OrderDetailsView";
import {
  Badge,
  Delta,
  EmptyState,
  Money,
  PageHeader,
  Panel,
  StatCard,
  TableSkeleton,
} from "@/components/admin/ui";

export const Route = createFileRoute("/admin/")({
  component: Dashboard,
});

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: "#d97706",
  confirmed: "#0284c7",
  processing: "#4f46e5",
  shipped: "#7c3aed",
  delivered: "#059669",
  cancelled: "#e11d48",
  refunded: "#78716c",
};

const compactMoney = (value: number) =>
  value >= 1000 ? `${(value / 1000).toFixed(1).replace(".", ",")}k TND` : formatTND(value);

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function Dashboard() {
  const { t, formatDateOnly } = useI18n();
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const { data, isLoading, isError, refetch } = useQuery(adminOverviewQuery(range));

  const revenueSpark = useMemo(() => data?.series.map((point) => point.revenue) ?? [], [data]);
  const ordersSpark = useMemo(() => data?.series.map((point) => point.orders) ?? [], [data]);
  const statusTotal = data?.statusBreakdown.reduce((sum, slice) => sum + slice.count, 0) ?? 0;

  return (
    <>
      <PageHeader
        eyebrow={`${t(greeting())}, Amira`}
        title={t("Overview")}
        description={`${formatDateOnly(new Date().toISOString())} · ${t("Here is how the atelier is doing.")}`}
        actions={
          <>
            <div className="inline-flex rounded-xl border border-border bg-card p-1">
              {([7, 30, 90] as const).map((value) => (
                <button
                  key={value}
                  onClick={() => setRange(value)}
                  className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${
                    range === value
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t("{count} days", { count: value })}
                </button>
              ))}
            </div>
            <Link
              to="/admin/products"
              search={{ new: "1" }}
              className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground h-9 px-4 text-sm hover:bg-primary/90"
            >
              <PackagePlus className="size-4" /> <T>New product</T>
            </Link>
          </>
        }
      />

      {isError ? (
        <Panel>
          <EmptyState
            icon={TrendingUp}
            title={t("We couldn't load the dashboard")}
            description={t("Your session may have expired, or the server is restarting.")}
            action={
              <button onClick={() => refetch()} className="rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm">
                <T>Try again</T>
              </button>
            }
          />
        </Panel>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {isLoading || !data ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-36 rounded-2xl border border-border bg-card animate-pulse" />
              ))
            ) : (
              <>
                <StatCard
                  label={t("Revenue")}
                  value={compactMoney(data.revenue)}
                  delta={data.revenueDelta}
                  hint={t("vs previous {count} days", { count: range })}
                  icon={CircleDollarSign}
                  sparkline={revenueSpark}
                />
                <StatCard
                  label={t("Orders")}
                  value={String(data.orders)}
                  delta={data.ordersDelta}
                  hint={t("{count} awaiting confirmation", { count: data.pendingOrders })}
                  icon={ShoppingBag}
                  sparkline={ordersSpark}
                />
                <StatCard
                  label={t("Average order")}
                  value={compactMoney(data.aov)}
                  delta={data.aovDelta}
                  hint={t("per paid order")}
                  icon={Banknote}
                />
                <StatCard
                  label={t("Units sold")}
                  value={String(data.units)}
                  delta={data.unitsDelta}
                  hint={
                    data.discount > 0
                      ? t("{amount} discounted", { amount: compactMoney(data.discount) })
                      : t("no discounts yet")
                  }
                  icon={Boxes}
                />
              </>
            )}
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr] mt-4">
            <Panel
              title={t("Revenue")}
              description={t("Daily revenue over the last {count} days", { count: range })}
              action={
                <Badge tone="primary">
                  <Sparkles className="size-3" /> {compactMoney(data?.revenue ?? 0)}
                </Badge>
              }
            >
              {isLoading || !data ? (
                <div className="h-72 rounded-xl bg-muted animate-pulse" />
              ) : (
                <ResponsiveContainer width="100%" height={288}>
                  <AreaChart data={data.series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.32} />
                        <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 6" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      minTickGap={28}
                      tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={58}
                      tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                      tickFormatter={(value: number) => (value >= 1000 ? `${Math.round(value / 1000)}k` : String(value))}
                    />
                    <Tooltip
                      formatter={(value: number, name) =>
                        name === "revenue"
                          ? [formatTND(Number(value)), t("Revenue")]
                          : [value, t("Orders")]
                      }
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid var(--color-border)",
                        background: "var(--color-card)",
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="var(--color-primary)"
                      strokeWidth={2}
                      fill="url(#revenueFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </Panel>

            <Panel title={t("Order pipeline")} description={t("Orders in this period")}>
              {isLoading || !data ? (
                <div className="h-72 rounded-xl bg-muted animate-pulse" />
              ) : data.statusBreakdown.length === 0 ? (
                <EmptyState icon={ShoppingBag} title={t("No orders yet")} description={t("Orders will appear here.")} />
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="relative h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.statusBreakdown}
                          dataKey="count"
                          nameKey="status"
                          innerRadius={52}
                          outerRadius={76}
                          paddingAngle={2}
                          strokeWidth={0}
                        >
                          {data.statusBreakdown.map((slice) => (
                            <Cell key={slice.status} fill={STATUS_COLORS[slice.status]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: number, name) => [
                            t("{count} orders", { count: value }),
                            t(ORDER_STATUS_LABELS[name as OrderStatus] ?? name),
                          ]}
                          contentStyle={{
                            borderRadius: 12,
                            border: "1px solid var(--color-border)",
                            background: "var(--color-card)",
                            fontSize: 12,
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 grid place-items-center pointer-events-none">
                      <div className="text-center">
                        <p className="font-display text-2xl leading-none">{statusTotal}</p>
                        <p className="text-[0.65rem] uppercase tracking-widest text-muted-foreground mt-1">
                          <T>Orders</T>
                        </p>
                      </div>
                    </div>
                  </div>
                  <ul className="space-y-2">
                    {data.statusBreakdown.map((slice) => (
                      <li key={slice.status} className="flex items-center gap-2 text-sm">
                        <span
                          className="size-2.5 rounded-full shrink-0"
                          style={{ background: STATUS_COLORS[slice.status] }}
                        />
                        <span className="flex-1 text-muted-foreground">
                          {t(ORDER_STATUS_LABELS[slice.status])}
                        </span>
                        <span className="tabular-nums">{slice.count}</span>
                        <span className="text-muted-foreground tabular-nums w-20 text-right">
                          {compactMoney(slice.total)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Panel>
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr] mt-4">
            <Panel
              title={t("Recent orders")}
              action={
                <Link to="/admin/orders" className="text-sm text-primary inline-flex items-center gap-1">
                  <T>View all</T> <ArrowRight className="size-3.5" />
                </Link>
              }
              bodyClassName="p-0"
            >
              {isLoading || !data ? (
                <TableSkeleton rows={6} cols={4} />
              ) : data.recentOrders.length === 0 ? (
                <EmptyState icon={ShoppingBag} title={t("No orders yet")} />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground border-b border-border/70">
                        <th className="px-5 py-3 font-medium"><T>Order</T></th>
                        <th className="px-5 py-3 font-medium"><T>Customer</T></th>
                        <th className="px-5 py-3 font-medium text-right"><T>Total</T></th>
                        <th className="px-5 py-3 font-medium"><T>Status</T></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {data.recentOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-secondary/40">
                          <td className="px-5 py-3">
                            <Link
                              to="/admin/orders/$id"
                              params={{ id: order.id }}
                              className="font-medium hover:text-primary"
                            >
                              {order.number}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {formatDateOnly(order.createdAt)}
                            </p>
                          </td>
                          <td className="px-5 py-3">
                            <p>{order.customer.firstName} {order.customer.lastName}</p>
                            <p className="text-xs text-muted-foreground">{order.customer.city}</p>
                          </td>
                          <td className="px-5 py-3 text-right">
                            <Money value={order.total} />
                          </td>
                          <td className="px-5 py-3">
                            <OrderStatusBadge status={order.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>

            <div className="space-y-4">
              <Panel
                title={t("Needs attention")}
                bodyClassName="p-0"
              >
                <ul className="divide-y divide-border/60 text-sm">
                  <AttentionRow
                    icon={ShoppingBag}
                    label={t("Pending orders")}
                    value={data?.pendingOrders ?? 0}
                    to="/admin/orders"
                  />
                  <AttentionRow
                    icon={MessageSquare}
                    label={t("Unread messages")}
                    value={data?.newMessages ?? 0}
                    to="/admin/messages"
                  />
                  <AttentionRow
                    icon={Star}
                    label={t("Reviews to moderate")}
                    value={data?.pendingReviews ?? 0}
                    to="/admin/reviews"
                  />
                  <AttentionRow
                    icon={Boxes}
                    label={t("Low-stock products")}
                    value={data?.lowStock.length ?? 0}
                    to="/admin/products"
                  />
                </ul>
              </Panel>

              <Panel title={t("Top products")} description={t("Best sellers in {count} days", { count: range })} bodyClassName="p-0">
                {isLoading || !data ? (
                  <TableSkeleton rows={4} cols={2} />
                ) : data.topProducts.length === 0 ? (
                  <EmptyState icon={Sparkles} title={t("No sales yet")} />
                ) : (
                  <ul className="divide-y divide-border/60">
                    {data.topProducts.map((product, index) => {
                      const max = data.topProducts[0]?.revenue ?? 1;
                      return (
                        <li key={product.slug} className="px-5 py-3 flex items-center gap-3">
                          <span className="text-xs text-muted-foreground w-4">{index + 1}</span>
                          <img
                            src={product.image}
                            alt=""
                            width={40}
                            height={40}
                            className="size-10 rounded-lg object-cover bg-cream"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm truncate">{product.name}</p>
                            <div className="h-1.5 rounded-full bg-muted mt-1.5 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary/70"
                                style={{ width: `${Math.max(6, (product.revenue / max) * 100)}%` }}
                              />
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm tabular-nums">{compactMoney(product.revenue)}</p>
                            <p className="text-xs text-muted-foreground">
                              {t("{count} units", { count: product.units })}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Panel>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3 mt-4">
            <Panel title={t("Low stock")} description={t("Reorder before it's too late")} bodyClassName="p-0">
              {data?.lowStock.length ? (
                <ul className="divide-y divide-border/60">
                  {data.lowStock.map((product) => (
                    <li key={product.id} className="px-5 py-3 flex items-center gap-3">
                      <img
                        src={product.image}
                        alt=""
                        width={36}
                        height={36}
                        className="size-9 rounded-lg object-cover bg-cream"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{product.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {t("threshold {count}", { count: product.lowStockThreshold })}
                        </p>
                      </div>
                      <Badge tone={product.stock === 0 ? "danger" : "warning"}>
                        {t("{count} left", { count: product.stock })}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState icon={Boxes} title={t("Stock looks healthy")} />
              )}
            </Panel>

            <Panel title={t("Customers")} description={t("Lifetime view")}>
              <div className="space-y-4">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="font-display text-3xl">{data?.customers ?? 0}</p>
                    <p className="text-xs text-muted-foreground">{t("unique customers")}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-3xl">
                      {Math.round((data?.repeatRate ?? 0) * 100)}%
                    </p>
                    <p className="text-xs text-muted-foreground">{t("repeat rate")}</p>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.round((data?.repeatRate ?? 0) * 100)}%` }}
                  />
                </div>
                <Link to="/admin/customers" className="text-sm text-primary inline-flex items-center gap-1">
                  <T>Open customer book</T> <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </Panel>

            <Panel title={t("This period")} description={t("Pulse of the shop")}>
              <ul className="space-y-3 text-sm">
                <li className="flex justify-between">
                  <span className="text-muted-foreground">{t("Newsletter subscribers")}</span>
                  <span className="tabular-nums">{data?.subscribers ?? 0}</span>
                </li>
                <li className="flex justify-between">
                  <span className="text-muted-foreground">{t("Average rating")}</span>
                  <span className="inline-flex items-center gap-1">
                    <Star className="size-3.5 fill-accent text-accent" />
                    {data?.averageRating ? data.averageRating.toFixed(1) : "—"}
                  </span>
                </li>
                <li className="flex justify-between">
                  <span className="text-muted-foreground">{t("Discounts given")}</span>
                  <Money value={data?.discount ?? 0} />
                </li>
                <li className="flex justify-between">
                  <span className="text-muted-foreground">{t("Revenue trend")}</span>
                  <Delta value={data?.revenueDelta ?? 0} />
                </li>
                <li className="flex justify-between">
                  <span className="text-muted-foreground">{t("Calendar")}</span>
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <CalendarDays className="size-3.5" /> {t("{count} days", { count: range })}
                  </span>
                </li>
              </ul>
            </Panel>
          </div>
        </>
      )}
    </>
  );
}

function AttentionRow({
  icon: Icon,
  label,
  value,
  to,
}: {
  icon: typeof ShoppingBag;
  label: string;
  value: number;
  to: "/admin/orders" | "/admin/messages" | "/admin/reviews" | "/admin/products";
}) {
  return (
    <li>
      <Link to={to} className="flex items-center gap-3 px-5 py-3 hover:bg-secondary/40">
        <Icon className="size-4 text-muted-foreground" />
        <span className="flex-1 text-muted-foreground">{label}</span>
        <span className="tabular-nums font-medium">{value}</span>
        <ArrowRight className="size-3.5 text-muted-foreground" />
      </Link>
    </li>
  );
}
