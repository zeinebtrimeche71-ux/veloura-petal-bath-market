import { Truck } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useCatalog } from "@/lib/catalog";
import { formatTND } from "@/lib/products";
import { T, useI18n } from "@/i18n/I18nProvider";

export function OrderSummary({ children }: { children?: React.ReactNode }) {
  const { totals } = useCart();
  const { settings } = useCatalog();
  const { t } = useI18n();
  const promoPercent = Math.round(settings.promoRate * 100);

  return (
    <aside className="rounded-3xl bg-card border border-border p-6 h-fit space-y-3">
      <h2 className="text-3xl"><T>Order summary</T></h2>
      <Row
        l={t("Subtotal ({count} {unit})", {
          count: totals.itemCount,
          unit: t(totals.itemCount === 1 ? "item" : "items"),
        })}
        v={formatTND(totals.subtotal)}
      />
      {totals.discount > 0 && (
        <Row
          l={t("Add-on discount ({percent}% on eligible items)", { percent: promoPercent })}
          v={`− ${formatTND(totals.discount)}`}
          accent
        />
      )}
      <Row
        l={t("Delivery")}
        v={totals.delivery === 0 ? t("Free") : formatTND(totals.delivery)}
        accent={totals.delivery === 0}
      />
      <div className="border-t border-border pt-3">
        <Row l={t("Total")} v={formatTND(totals.total)} big />
      </div>
      {settings.freeDelivery ? (
        <p className="flex gap-2 items-center text-sm text-muted-foreground">
          <Truck className="size-4" /> <T>Free delivery everywhere in Tunisia</T>
        </p>
      ) : (
        <p className="flex gap-2 items-center text-sm text-muted-foreground">
          <Truck className="size-4" /> <T>Delivery calculated at checkout</T>
        </p>
      )}
      {children}
    </aside>
  );
}

function Row({ l, v, accent, big }: { l: string; v: string; accent?: boolean; big?: boolean }) {
  return (
    <div
      className={`flex justify-between gap-4 ${big ? "text-xl font-medium" : ""} ${accent ? "text-primary" : ""}`}
    >
      <span>{l}</span>
      <span className="shrink-0">{v}</span>
    </div>
  );
}
