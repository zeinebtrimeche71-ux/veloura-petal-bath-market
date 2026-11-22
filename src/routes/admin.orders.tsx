import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpDown,
  CheckCircle2,
  Download,
  FileText,
  Filter,
  Inbox,
  MapPin,
  Phone,
  Search,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { T, useI18n } from "@/i18n/I18nProvider";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type Order,
  type OrderStatus,
} from "@/lib/catalog-types";
import { adminOrdersQuery, type OrderFilters } from "@/lib/admin-queries";
import { generateInvoicePdf } from "@/lib/invoice-pdf";
import { OrderStatusBadge } from "@/components/OrderDetailsView";
import {
  Badge,
  EmptyState,
  Money,
  PageHeader,
  Pagination,
  PaymentBadge,
  SearchField,
  TableSkeleton,
} from "@/components/admin/ui";
import { adminChangeOrderStatusFn } from "@/functions/admin";

type OrdersSearch = {
  status?: OrderStatus;
  q?: string;
  range?: 7 | 30 | 90;
  page?: number;
  sort?: OrderFilters["sort"];
};

/** Explicit `undefined` removes a search param instead of serializing it. */
type SearchPatch<T> = { [K in keyof T]?: T[K] | undefined };

function applySearchPatch<T extends object>(current: T, patch: SearchPatch<T>): T {
  const next = { ...(current as Record<string, unknown>) };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  return next as T;
}

export const Route = createFileRoute("/admin/orders")({
  validateSearch: (search: Record<string, unknown>): OrdersSearch => ({
    ...(typeof search['status'] === "string" && ORDER_STATUSES.includes(search['status'] as OrderStatus)
      ? { status: search['status'] as OrderStatus }
      : {}),
    ...(typeof search['q'] === "string" && search['q'] ? { q: search['q'] } : {}),
    ...(search['range'] === 7 || search['range'] === 30 || search['range'] === 90
      ? { range: search['range'] as 7 | 30 | 90 }
      : {}),
    ...(typeof search['page'] === "number" && search['page'] > 1 ? { page: search['page'] } : {}),
    ...(typeof search['sort'] === "string"
      ? { sort: search['sort'] as OrderFilters["sort"] }
      : {}),
  }),
  component: AdminOrders,
});

const PAGE_SIZE = 12;

function AdminOrders() {
  const { t, formatDate } = useI18n();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const isDetail = useRouterState({
    select: (state) => state.location.pathname.startsWith("/admin/orders/"),
  });
  const [term, setTerm] = useState(search.q ?? "");
  const [invoiceBusy, setInvoiceBusy] = useState<string | null>(null);

  const filters: OrderFilters = {
    status: search.status ?? "all",
    q: search.q ?? "",
    range: search.range ?? 0,
    page: search.page ?? 1,
    pageSize: PAGE_SIZE,
    sort: search.sort ?? "newest",
  };

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    ...adminOrdersQuery(filters),
    placeholderData: keepPreviousData,
  });

  const advance = useMutation({
    mutationFn: (input: { id: string; status: OrderStatus }) =>
      adminChangeOrderStatusFn({ data: { id: input.id, status: input.status } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(
        t("Order {number} marked {status}", {
          number: result.order.number,
          status: t(ORDER_STATUS_LABELS[result.order.status]),
        }),
      );
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: () => toast.error(t("We couldn't update the order.")),
  });

  const generateInvoice = async (order: Order, mode: "open" | "download") => {
    setInvoiceBusy(order.id);
    try {
      await generateInvoicePdf(order, mode);
    } catch {
      toast.error(t("We couldn't generate the invoice."));
    } finally {
      setInvoiceBusy(null);
    }
  };

  const update = (patch: SearchPatch<OrdersSearch>) => {
    const next = applySearchPatch(search, patch);
    navigate({ to: "/admin/orders", search: next, replace: true });
  };

  const rows = data?.rows ?? [];

  const exportCsv = () => {
    if (!rows.length) {
      toast.error(t("Nothing to export on this page."));
      return;
    }
    const header = [
      t("Order"),
      t("Date"),
      t("Customer"),
      t("Email"),
      t("Phone"),
      t("City"),
      t("Status"),
      t("Payment"),
      t("Total"),
    ];
    const lines = rows.map((order) =>
      [
        order.number,
        order.createdAt.slice(0, 10),
        `${order.customer.firstName} ${order.customer.lastName}`,
        order.customer.email,
        order.customer.phone,
        order.customer.city,
        order.status,
        order.paymentStatus,
        order.total.toFixed(3),
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `veloura-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success(t("Orders exported"));
  };

  if (isDetail) return <Outlet />;

  return (
    <>
      <PageHeader
        eyebrow={t("Commerce")}
        title={t("Orders")}
        description={t("Every parcel, from the first tap on checkout to the knock at the door.")}
        actions={
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card h-9 px-3 text-sm hover:border-primary/40"
          >
            <Download className="size-4" /> <T>Export page</T>
          </button>
        }
      />

      <div className="rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-3 p-4 border-b border-border/70 lg:flex-row lg:items-center">
          <form
            className="flex-1 min-w-0"
            onSubmit={(event) => {
              event.preventDefault();
              update({ q: term.trim(), page: 1 });
            }}
          >
            <div className="flex items-center gap-2">
              <SearchField
                value={term}
                onChange={setTerm}
                placeholder={t("Order number, name, email, city…")}
              />
              <button className="rounded-xl bg-primary text-primary-foreground h-9 px-3 text-sm shrink-0">
                <Search className="size-4" />
              </button>
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 rounded-xl border border-border bg-background h-9 px-3 text-sm">
              <Filter className="size-4 text-muted-foreground" />
              <select
                value={filters.range}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  update({
                    range: value === 0 ? undefined : (value as 7 | 30 | 90),
                    page: 1,
                  });
                }}
                className="bg-transparent outline-none"
              >
                <option value={0}>{t("All time")}</option>
                <option value={7}>{t("Last 7 days")}</option>
                <option value={30}>{t("Last 30 days")}</option>
                <option value={90}>{t("Last 90 days")}</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-2 rounded-xl border border-border bg-background h-9 px-3 text-sm">
              <ArrowUpDown className="size-4 text-muted-foreground" />
              <select
                value={filters.sort}
                onChange={(event) =>
                  update({ sort: event.target.value as OrderFilters["sort"], page: 1 })
                }
                className="bg-transparent outline-none"
              >
                <option value="newest">{t("Newest first")}</option>
                <option value="oldest">{t("Oldest first")}</option>
                <option value="total-desc">{t("Highest total")}</option>
                <option value="total-asc">{t("Lowest total")}</option>
              </select>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-border/70">
          <StatusPill
            label={t("All")}
            active={!search.status}
            onClick={() => update({ status: undefined, page: 1 })}
          />
          {ORDER_STATUSES.map((status) => (
            <StatusPill
              key={status}
              label={t(ORDER_STATUS_LABELS[status])}
              active={search.status === status}
              onClick={() => update({ status, page: 1 })}
            />
          ))}
          {search.q && (
            <Badge tone="primary" className="ml-auto">
              “{search.q}” <button onClick={() => { setTerm(""); update({ q: undefined, page: 1 }); }}>×</button>
            </Badge>
          )}
        </div>

        {isError ? (
          <EmptyState
            icon={ShoppingBag}
            title={t("Orders could not be loaded")}
            description={t("Your session may have expired.")}
            action={
              <button
                onClick={() => refetch()}
                className="rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm"
              >
                <T>Try again</T>
              </button>
            }
          />
        ) : isLoading ? (
          <TableSkeleton rows={8} cols={6} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={t("No orders match these filters")}
            description={t("Try clearing the search or widening the date range.")}
            action={
              <Link
                to="/admin/orders"
                className="rounded-xl border border-border px-4 py-2 text-sm hover:border-primary/40"
              >
                <T>Reset filters</T>
              </Link>
            }
          />
        ) : (
          <div className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-70" : ""}`}>
            <table className="w-full text-sm min-w-[860px]">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground border-b border-border/70">
                  <th className="px-4 py-3 font-medium"><T>Order</T></th>
                  <th className="px-4 py-3 font-medium"><T>Customer</T></th>
                  <th className="px-4 py-3 font-medium"><T>Items</T></th>
                  <th className="px-4 py-3 font-medium text-right"><T>Total</T></th>
                  <th className="px-4 py-3 font-medium"><T>Status</T></th>
                  <th className="px-4 py-3 font-medium"><T>Payment</T></th>
                  <th className="px-4 py-3 font-medium text-right"><T>Quick action</T></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {rows.map((order) => (
                  <tr key={order.id} className="hover:bg-secondary/40">
                    <td className="px-4 py-3">
                      <Link
                        to="/admin/orders/$id"
                        params={{ id: order.id }}
                        className="font-medium hover:text-primary"
                      >
                        {order.number}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(order.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p>
                        {order.customer.firstName} {order.customer.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <MapPin className="size-3" /> {order.customer.city}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Phone className="size-3" /> {order.customer.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="tabular-nums">
                        {order.items.reduce((sum, item) => sum + item.qty, 0) === 1
                          ? t("1 unit")
                          : t("{count} units", {
                              count: order.items.reduce((sum, item) => sum + item.qty, 0),
                            })}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {order.items.length === 1
                          ? t("1 line")
                          : t("{count} lines", { count: order.items.length })}
                        {order.addOnApplied ? ` · ${t("Add-on discount")}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Money value={order.total} className="font-medium" />
                      {order.discount > 0 && (
                        <p className="text-xs text-primary">
                          −{order.discount.toFixed(3)} {t("promo")}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3">
                      <PaymentBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <QuickAction
                        status={order.status}
                        pending={advance.isPending && advance.variables?.id === order.id}
                        onAdvance={(next) => advance.mutate({ id: order.id, status: next })}
                      />
                      <div className="mt-2 flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void generateInvoice(order, "open")}
                          disabled={invoiceBusy === order.id}
                          aria-label={t("Open invoice")}
                          title={t("Open invoice")}
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs hover:border-primary/50 hover:text-primary disabled:opacity-50"
                        >
                          <FileText className="size-3.5" /> <T>Open invoice</T>
                        </button>
                        <button
                          type="button"
                          onClick={() => void generateInvoice(order, "download")}
                          disabled={invoiceBusy === order.id}
                          aria-label={t("Download invoice")}
                          title={t("Download invoice")}
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs hover:border-primary/50 hover:text-primary disabled:opacity-50"
                        >
                          <Download className="size-3.5" /> <T>Download invoice</T>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && rows.length > 0 && (
          <Pagination
            page={data.page}
            pageCount={data.pageCount}
            total={data.total}
            pageSize={data.pageSize}
            onPageChange={(page) => update({ page })}
          />
        )}
      </div>
    </>
  );
}

function StatusPill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs transition-colors ${
        active
          ? "bg-primary text-primary-foreground"
          : "bg-secondary/70 text-foreground/70 hover:bg-secondary"
      }`}
    >
      {label}
    </button>
  );
}

function QuickAction({
  status,
  pending,
  onAdvance,
}: {
  status: OrderStatus;
  pending: boolean;
  onAdvance: (status: OrderStatus) => void;
}) {
  if (status === "pending") {
    return (
      <button
        onClick={() => onAdvance("confirmed")}
        disabled={pending}
        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:border-primary/50 hover:text-primary disabled:opacity-50"
      >
        <CheckCircle2 className="size-3.5" /> <T>Confirm</T>
      </button>
    );
  }
  if (status === "confirmed") {
    return (
      <button
        onClick={() => onAdvance("processing")}
        disabled={pending}
        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:border-primary/50 hover:text-primary disabled:opacity-50"
      >
        <T>Prepare</T>
      </button>
    );
  }
  if (status === "processing") {
    return (
      <button
        onClick={() => onAdvance("shipped")}
        disabled={pending}
        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:border-primary/50 hover:text-primary disabled:opacity-50"
      >
        <Truck className="size-3.5" /> <T>Ship</T>
      </button>
    );
  }
  if (status === "shipped") {
    return (
      <button
        onClick={() => onAdvance("delivered")}
        disabled={pending}
        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:border-primary/50 hover:text-primary disabled:opacity-50"
      >
        <CheckCircle2 className="size-3.5" /> <T>Delivered</T>
      </button>
    );
  }
  return <span className="text-xs text-muted-foreground">—</span>;
}
