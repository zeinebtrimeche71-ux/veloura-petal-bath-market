import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  Clock,
  Package,
  PackageCheck,
  RotateCcw,
  Truck,
  XCircle,
} from "lucide-react";

import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderStatus,
  type PublicOrder,
} from "@/lib/catalog-types";
import { formatTND } from "@/lib/products";
import { T, useI18n } from "@/i18n/I18nProvider";
import { localizeOrderItem } from "@/i18n/localize";

const STATUS_ICON: Record<OrderStatus, typeof Clock> = {
  pending: Clock,
  confirmed: CheckCircle2,
  processing: Package,
  shipped: Truck,
  delivered: PackageCheck,
  cancelled: XCircle,
  refunded: RotateCcw,
};

const STATUS_TONE: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  processing: "bg-indigo-100 text-indigo-800",
  shipped: "bg-violet-100 text-violet-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-rose-100 text-rose-800",
  refunded: "bg-stone-200 text-stone-700",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useI18n();
  const Icon = STATUS_ICON[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${STATUS_TONE[status]}`}
    >
      <Icon className="size-3.5" />
      {t(ORDER_STATUS_LABELS[status])}
    </span>
  );
}

export function OrderDetailsView({ order }: { order: PublicOrder }) {
  const { t, locale, formatDate } = useI18n();
  const created = formatDate(order.createdAt);
  const timeline = [...order.timeline].sort((a, b) => (a.at < b.at ? 1 : -1));

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-8">
      <div className="space-y-6">
        <div className="rounded-3xl bg-card border border-border p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="eyebrow"><T>Order</T></p>
              <h2 className="text-3xl mt-1">{order.number}</h2>
              <p className="text-sm text-muted-foreground mt-1">
                {t("Placed {date}", { date: created })}
              </p>
            </div>
            <OrderStatusBadge status={order.status} />
          </div>

          <ul className="mt-6 space-y-3">
            {order.items.map((item) => {
              const { name, size } = localizeOrderItem(item, locale);
              return (
                <li key={item.slug} className="flex items-center gap-4">
                  <img
                    src={item.image}
                    alt={name}
                    width={64}
                    height={64}
                    className="size-16 rounded-2xl object-cover bg-cream"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">
                      {name} <span className="text-muted-foreground">× {item.qty}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">{size}</p>
                  </div>
                  <span className="text-sm">{formatTND(item.lineTotal)}</span>
                </li>
              );
            })}
          </ul>

          <dl className="mt-6 border-t border-border pt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground"><T>Subtotal</T></dt>
              <dd>{formatTND(order.subtotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-primary">
                <dt><T>Add-on discount</T></dt>
                <dd>− {formatTND(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted-foreground"><T>Delivery</T></dt>
              <dd>{order.delivery === 0 ? t("Free") : formatTND(order.delivery)}</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-2 text-lg font-medium">
              <dt><T>Total</T></dt>
              <dd className="text-primary">{formatTND(order.total)}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-3xl bg-card border border-border p-6">
          <h3 className="text-2xl"><T>Order journey</T></h3>
          <ol className="mt-5 space-y-5">
            {timeline.map((event, index) => {
              const Icon = STATUS_ICON[event.status];
              return (
                <li key={`${event.at}-${index}`} className="flex gap-4">
                  <span className="size-9 shrink-0 rounded-full bg-secondary grid place-items-center text-primary">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <p className="font-medium">{t(ORDER_STATUS_LABELS[event.status])}</p>
                    <p className="text-sm text-muted-foreground">{t(event.note)}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDate(event.at)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-3xl bg-card border border-border p-6">
          <h3 className="text-xl"><T>Delivery to</T></h3>
          <p className="mt-3 font-medium">
            {order.customer.firstName} {order.customer.lastName}
          </p>
          <p className="text-sm text-muted-foreground">{order.customer.address}</p>
          <p className="text-sm text-muted-foreground">
            {order.customer.postalCode ? `${order.customer.postalCode} ` : ""}
            {order.customer.city}
          </p>
          <p className="text-sm text-muted-foreground mt-2">{order.customer.phone}</p>
          <p className="text-sm text-muted-foreground">{order.customer.email}</p>
          {order.customer.notes && (
            <p className="mt-3 text-sm rounded-2xl bg-secondary p-3">“{order.customer.notes}”</p>
          )}
        </div>

        <div className="rounded-3xl bg-card border border-border p-6 text-sm space-y-2">
          <h3 className="text-xl"><T>Payment</T></h3>
          <p className="flex justify-between">
            <span className="text-muted-foreground"><T>Method</T></span>
            <span>{order.paymentMethod === "cod" ? t("Cash on delivery") : t("Card")}</span>
          </p>
          <p className="flex justify-between">
            <span className="text-muted-foreground"><T>Status</T></span>
            <span>{t(PAYMENT_STATUS_LABELS[order.paymentStatus])}</span>
          </p>
          {order.trackingNumber && (
            <p className="flex justify-between">
              <span className="text-muted-foreground"><T>Tracking</T></span>
              <span>{order.trackingNumber}</span>
            </p>
          )}
        </div>

        <div className="rounded-3xl bg-blush-gradient border border-primary/20 p-6 text-sm">
          <p className="font-medium"><T>Need a hand?</T></p>
          <p className="text-muted-foreground mt-1">
            <T>Write to us and we'll help with this order.</T>
          </p>
          <Link to="/contact" className="text-primary mt-2 inline-block">
            <T>Contact the atelier →</T>
          </Link>
        </div>
      </aside>
    </div>
  );
}
