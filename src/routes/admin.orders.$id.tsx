import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  CircleDollarSign,
  ClipboardList,
  Clock,
  Download,
  FileText,
  Mail,
  MapPin,
  Package,
  Phone,
  Receipt,
  Save,
  StickyNote,
  Truck,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { T, useI18n } from "@/i18n/I18nProvider";
import {
  ORDER_STATUS_LABELS,
  nextStatuses,
  type OrderStatus,
} from "@/lib/catalog-types";
import { adminOrderQuery } from "@/lib/admin-queries";
import { generateInvoicePdf } from "@/lib/invoice-pdf";
import { formatTND } from "@/lib/products";
import { OrderStatusBadge } from "@/components/OrderDetailsView";
import {
  Badge,
  EmptyState,
  Money,
  PageHeader,
  Panel,
  PaymentBadge,
  TableSkeleton,
} from "@/components/admin/ui";
import {
  adminChangeOrderStatusFn,
  adminSetPaymentFn,
  adminUpdateOrderFn,
} from "@/functions/admin";

export const Route = createFileRoute("/admin/orders/$id")({
  component: AdminOrderDetail,
});

function AdminOrderDetail() {
  const { t, formatDate } = useI18n();
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const { data: order, isLoading, isError, refetch } = useQuery(adminOrderQuery(id));

  const [status, setStatus] = useState<OrderStatus | "">("");
  const [note, setNote] = useState("");
  const [tracking, setTracking] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [invoiceBusy, setInvoiceBusy] = useState<"open" | "download" | null>(null);

  useEffect(() => {
    if (!order) return;
    setTracking(order.trackingNumber ?? "");
    setInternalNote(order.internalNote);
    setStatus("");
    setNote("");
  }, [order?.id, order?.updatedAt]);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
  };

  const changeStatus = useMutation({
    mutationFn: (input: { status: OrderStatus; note: string }) =>
      adminChangeOrderStatusFn({ data: { id, status: input.status, note: input.note } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(
        t("Order is now {status}", {
          status: t(ORDER_STATUS_LABELS[result.order.status]).toLowerCase(),
        }),
      );
      setStatus("");
      setNote("");
      await invalidate();
    },
    onError: () => toast.error(t("We couldn't update the order.")),
  });

  const togglePayment = useMutation({
    mutationFn: (paid: boolean) => adminSetPaymentFn({ data: { id, paid } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(t(result.order.paymentStatus === "paid" ? "Cash received" : "Awaiting collection"));
      await invalidate();
    },
    onError: () => toast.error(t("We couldn't update the payment status.")),
  });

  const saveDetails = useMutation({
    mutationFn: () =>
      adminUpdateOrderFn({ data: { id, internalNote, trackingNumber: tracking } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(t("Order details saved"));
      await invalidate();
    },
    onError: () => toast.error(t("We couldn't save the order details.")),
  });

  if (isError) {
    return (
      <Panel>
        <EmptyState
          icon={ClipboardList}
          title={t("Order not found")}
          description={t("It may have been removed, or your session expired.")}
          action={
            <button
              onClick={() => refetch()}
              className="rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm"
            >
              <T>Try again</T>
            </button>
          }
        />
      </Panel>
    );
  }

  if (isLoading || !order) {
    return (
      <>
        <div className="h-24 rounded-2xl bg-muted animate-pulse mb-4" />
        <div className="rounded-2xl border border-border bg-card">
          <TableSkeleton rows={6} cols={4} />
        </div>
      </>
    );
  }

  const invoice = async (mode: "open" | "download") => {
    setInvoiceBusy(mode);
    try {
      await generateInvoicePdf(order, mode);
    } catch {
      toast.error(t("We couldn't generate the invoice."));
    } finally {
      setInvoiceBusy(null);
    }
  };

  const allowed = nextStatuses(order.status);
  const units = order.items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <>
      <Link
        to="/admin/orders"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary mb-4"
      >
        <ArrowLeft className="size-4" /> <T>All orders</T>
      </Link>

      <PageHeader
        eyebrow={t("Placed {date}", { date: formatDate(order.createdAt) })}
        title={order.number}
        description={`${units === 1 ? t("1 unit") : t("{count} units", { count: units })} · ${order.items.length === 1 ? t("1 line") : t("{count} lines", { count: order.items.length })} · ${t(order.paymentMethod === "cod" ? "Cash on delivery" : "Card payment")}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentBadge status={order.paymentStatus} />
            {order.isDemo && <Badge tone="neutral"><T>Demo data</T></Badge>}
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr] items-start">
        <div className="space-y-4">
          <Panel title={t("Items")} bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground border-b border-border/70">
                    <th className="px-5 py-3 font-medium"><T>Product</T></th>
                    <th className="px-5 py-3 font-medium text-right"><T>Unit</T></th>
                    <th className="px-5 py-3 font-medium text-right"><T>Qty</T></th>
                    <th className="px-5 py-3 font-medium text-right"><T>Line total</T></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {order.items.map((item) => (
                    <tr key={item.slug}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.image}
                            alt=""
                            width={44}
                            height={44}
                            className="size-11 rounded-lg object-cover bg-cream"
                          />
                          <div className="min-w-0">
                            <p className="font-medium truncate">{item.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.size}
                              {item.promoEligible && ` · ${t("promo eligible")}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums">
                        {formatTND(item.unitPrice)}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums">{item.qty}</td>
                      <td className="px-5 py-3 text-right tabular-nums font-medium">
                        {formatTND(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="px-5 py-4 space-y-2 text-sm border-t border-border/70">
              <Row label={t("Subtotal")} value={formatTND(order.subtotal)} />
              {order.discount > 0 && (
                <Row
                  label={t("Add-on discount")}
                  value={`− ${formatTND(order.discount)}`}
                  tone="text-primary"
                />
              )}
              <Row
                label={t("Delivery")}
                value={order.delivery === 0 ? t("Free") : formatTND(order.delivery)}
              />
              <div className="flex justify-between border-t border-border pt-2 text-base font-medium">
                <dt><T>Total</T></dt>
                <dd className="text-primary">
                  <Money value={order.total} />
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel
            title={t("Journey")}
            description={t("Every status change, newest first")}
            action={<Badge tone="primary">{order.timeline.length} {t("events")}</Badge>}
          >
            <ol className="space-y-5">
              {[...order.timeline]
                .sort((a, b) => (a.at < b.at ? 1 : -1))
                .map((event, index) => (
                  <li key={`${event.at}-${index}`} className="flex gap-4">
                    <span className="mt-0.5 size-8 shrink-0 rounded-full bg-secondary grid place-items-center text-primary">
                      <Clock className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium flex items-center gap-2">
                        {t(ORDER_STATUS_LABELS[event.status])}
                        <Badge tone={event.by === "admin" ? "info" : "neutral"}>
                          {t(event.by === "admin" ? "Admin" : "Customer")}
                        </Badge>
                      </p>
                      <p className="text-sm text-muted-foreground">{t(event.note)}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatDate(event.at)}
                      </p>
                    </div>
                  </li>
                ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title={t("Customer")} bodyClassName="space-y-3 text-sm">
            <p className="font-medium text-base flex items-center gap-2">
              <User className="size-4 text-primary" />
              {order.customer.firstName} {order.customer.lastName}
            </p>
            <p className="flex items-start gap-2 text-muted-foreground">
              <MapPin className="size-4 mt-0.5 shrink-0" />
              <span>
                {order.customer.address}
                <br />
                {order.customer.postalCode ? `${order.customer.postalCode} ` : ""}
                {order.customer.city}
              </span>
            </p>
            <a
              href={`tel:${order.customer.phone}`}
              className="flex items-center gap-2 text-muted-foreground hover:text-primary"
            >
              <Phone className="size-4" /> {order.customer.phone}
            </a>
            <a
              href={`mailto:${order.customer.email}`}
              className="flex items-center gap-2 text-muted-foreground hover:text-primary break-all"
            >
              <Mail className="size-4 shrink-0" /> {order.customer.email}
            </a>
            {order.customer.notes && (
              <p className="rounded-xl bg-secondary/70 p-3 text-muted-foreground">
                “{order.customer.notes}”
              </p>
            )}
            <div className="pt-2 border-t border-border/70 flex items-center justify-between">
              <span className="text-muted-foreground">{t("Payment")}</span>
              <div className="flex items-center gap-2">
                <PaymentBadge status={order.paymentStatus} />
                <button
                  onClick={() => togglePayment.mutate(order.paymentStatus !== "paid")}
                  disabled={togglePayment.isPending || order.paymentStatus === "refunded"}
                  className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs hover:border-primary/50 hover:text-primary disabled:opacity-50"
                >
                  <CircleDollarSign className="size-3.5" />
                  {order.paymentStatus === "paid"
                    ? t("Mark awaiting collection")
                    : t("Mark cash received")}
                </button>
              </div>
            </div>
          </Panel>

          <Panel title={t("Fulfilment")} description={t("Move the order through the pipeline")}>
            {allowed.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("This order is {status} — no further transitions are available.", {
                  status: t(ORDER_STATUS_LABELS[order.status]).toLowerCase(),
                })}
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {allowed.map((next) => (
                    <button
                      key={next}
                      onClick={() => setStatus(next)}
                      className={`rounded-xl border px-3 py-1.5 text-sm transition-colors ${
                        status === next
                          ? "border-primary bg-secondary text-primary"
                          : "border-border hover:border-primary/40"
                      }`}
                    >
                      {t(ORDER_STATUS_LABELS[next])}
                    </button>
                  ))}
                </div>
                {status && (
                  <div className="space-y-2 animate-rise">
                    <label className="block">
                      <span className="block text-xs text-muted-foreground mb-1">
                        {t("Note for the journey (optional)")}
                      </span>
                      <input
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        placeholder={t(
                          status === "shipped"
                            ? "Handed to Aramex, tracking 1234"
                            : "Add context…",
                        )}
                        className="w-full rounded-xl border border-input bg-background px-3 h-9 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <button
                      onClick={() => changeStatus.mutate({ status, note })}
                      disabled={changeStatus.isPending}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground h-9 text-sm hover:bg-primary/90 disabled:opacity-60"
                    >
                      <Check className="size-4" />
                      {changeStatus.isPending
                        ? t("Updating…")
                        : t("Mark {status}", {
                            status: t(ORDER_STATUS_LABELS[status]).toLowerCase(),
                          })}
                    </button>
                    {(status === "cancelled" || status === "refunded") && (
                      <p className="text-xs text-amber-700">
                        {status === "cancelled"
                          ? t("Cancelling returns the reserved stock to the catalogue.")
                          : t("Refunding keeps stock as sold and marks the payment refunded.")}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </Panel>

          <Panel title={t("Internal details")} description={t("Only staff can see this")}>
            <div className="space-y-3">
              <label className="block">
                <span className="block text-xs text-muted-foreground mb-1 flex items-center gap-1">
                  <Truck className="size-3.5" /> {t("Tracking number")}
                </span>
                <input
                  value={tracking}
                  onChange={(event) => setTracking(event.target.value)}
                  placeholder={t("e.g. ARX-882311")}
                  className="w-full rounded-xl border border-input bg-background px-3 h-9 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="block text-xs text-muted-foreground mb-1 flex items-center gap-1">
                  <StickyNote className="size-3.5" /> {t("Internal note")}
                </span>
                <textarea
                  value={internalNote}
                  onChange={(event) => setInternalNote(event.target.value)}
                  rows={3}
                  placeholder={t("Packed with a rose sprig, customer asked for no plastic…")}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <button
                onClick={() => saveDetails.mutate()}
                disabled={saveDetails.isPending}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-border h-9 text-sm hover:border-primary/40 disabled:opacity-60"
              >
                <Save className="size-4" /> {saveDetails.isPending ? t("Saving…") : t("Save details")}
              </button>
            </div>
          </Panel>

          <Panel title={t("Receipt")} bodyClassName="text-sm space-y-2">
            <Row label={t("Order id")} value={order.id} mono />
            <Row label={t("Currency")} value={t("TND")} />
            <Row
              label={t("Add-on discount")}
              value={t(order.addOnApplied ? "Applied" : "Not applied")}
            />
            <Row label={t("Updated")} value={formatDate(order.updatedAt)} />
            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => void invoice("open")}
                disabled={invoiceBusy !== null}
                aria-label={t("Open invoice")}
                title={t("Open invoice")}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border h-9 text-sm hover:border-primary/40 disabled:opacity-60"
              >
                <FileText className="size-4" /> <T>Open invoice</T>
              </button>
              <button
                type="button"
                onClick={() => void invoice("download")}
                disabled={invoiceBusy !== null}
                aria-label={t("Download invoice")}
                title={t("Download invoice")}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border h-9 text-sm hover:border-primary/40 disabled:opacity-60"
              >
                <Download className="size-4" /> <T>Download invoice</T>
              </button>
            </div>
            <div className="pt-2 flex gap-2">
              <Link
                to="/admin/orders"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border h-9 text-sm hover:border-primary/40"
              >
                <Receipt className="size-4" /> <T>All orders</T>
              </Link>
              <Link
                to="/admin/products"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border h-9 text-sm hover:border-primary/40"
              >
                <Package className="size-4" /> <T>Catalogue</T>
              </Link>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

function Row({
  label,
  value,
  tone,
  mono,
}: {
  label: string;
  value: string;
  tone?: string;
  mono?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`text-right ${tone ?? ""} ${mono ? "font-mono text-xs" : ""}`}>{value}</dd>
    </div>
  );
}
