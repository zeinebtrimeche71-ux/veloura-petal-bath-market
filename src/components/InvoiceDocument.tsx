import type { CSSProperties } from "react";

import { translate } from "@/i18n/translate";
import { localeDirection } from "@/i18n/types";
import { formatLocaleDateOnly, localizeOrderItem } from "@/i18n/localize";
import { formatTND } from "@/lib/products";
import type { Order } from "@/lib/catalog-types";

/**
 * Hidden, print-styled invoice rendered only inside the PDF generator.
 * Every value comes from the saved order; nothing is invented for the PDF.
 */
export function InvoiceDocument({ order }: { order: Order }) {
  const locale = order.locale ?? "en";
  const t = (key: string) => translate(locale, key);
  const rtl = localeDirection(locale) === "rtl";
  const customer = `${order.customer.firstName} ${order.customer.lastName}`.trim();

  const shell: CSSProperties = {
    width: 794,
    minHeight: 1123,
    boxSizing: "border-box",
    padding: "56px 58px",
    background: "#ffffff",
    color: "#33241f",
    fontFamily:
      locale === "ar"
        ? '"Noto Naskh Arabic", "Jost", system-ui, sans-serif'
        : '"Jost", system-ui, sans-serif',
    direction: rtl ? "rtl" : "ltr",
    textAlign: rtl ? "right" : "left",
    fontSize: 15,
    lineHeight: 1.7,
  };

  const muted = { color: "#7b6a61" } as const;
  const label = { ...muted, fontSize: 12, letterSpacing: rtl ? 0 : 0.04 } as const;
  const strong = { fontWeight: 600 } as const;
  const rule = { borderTop: "1px solid #e7d9d0" } as const;

  return (
    <div style={shell} data-invoice-document="true">
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <img src="/veloura-logo.png" alt="VELOURA" width={64} height={64} style={{ width: 64, height: 64, borderRadius: 32 }} />
          <div>
            <div style={{ fontSize: 22, letterSpacing: 0.18, color: "#a35f5f" }}>VELOURA</div>
            <div style={label}>{t("Handmade in Tunisia")}</div>
          </div>
        </div>
        <div style={{ textAlign: rtl ? "left" : "right" }}>
          <div style={{ fontSize: 25, fontWeight: 600 }}>{t("Tax invoice")}</div>
          <div style={label}>{t("Invoice number")}: {order.invoiceNumber}</div>
          <div style={label}>{t("Order number")}: {order.number}</div>
          <div style={label}>{t("Invoice date")}: {formatLocaleDateOnly(order.createdAt, locale)}</div>
        </div>
      </div>

      <div style={{ ...rule, marginTop: 28, paddingTop: 24, display: "flex", gap: 48 }}>
        <div style={{ flex: 1 }}>
          <div style={label}>{t("Bill to")}</div>
          <div style={{ ...strong, fontSize: 17 }}>{customer}</div>
          <div>{order.customer.address}</div>
          <div>
            {order.customer.postalCode ? `${order.customer.postalCode} ` : ""}
            {order.customer.city}
          </div>
          <div>{order.customer.phone}</div>
          <div>{order.customer.email}</div>
        </div>
        <div style={{ flex: 1, textAlign: rtl ? "left" : "right" }}>
          <div style={label}>{t("Payment method")}</div>
          <div style={strong}>{t("Cash on delivery")}</div>
          <div style={label}>{t("Payment due on delivery")}</div>
          <div style={{ marginTop: 14, ...label }}>{t("Order date")}: {formatLocaleDateOnly(order.createdAt, locale)}</div>
        </div>
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 30, fontSize: 14 }}>
        <thead>
          <tr style={{ background: "#fbf4ee", color: "#6d5147" }}>
            <th style={{ ...cellStyle(rtl), width: "48%" }}>{t("Product")}</th>
            <th style={{ ...cellStyle(rtl), width: "12%", textAlign: "center" }}>{t("Qty")}</th>
            <th style={{ ...cellStyle(rtl), width: "20%", textAlign: rtl ? "left" : "right" }}>{t("Price")}</th>
            <th style={{ ...cellStyle(rtl), width: "20%", textAlign: rtl ? "left" : "right" }}>{t("Amount")}</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, index) => {
            const localized = localizeOrderItem(item, locale);
            return (
              <tr key={`${item.slug}-${index}`} style={rule}>
                <td style={cellStyle(rtl)}>
                  <div style={strong}>{localized.name}</div>
                  {localized.size ? <div style={label}>{localized.size}</div> : null}
                </td>
                <td style={{ ...cellStyle(rtl), textAlign: "center" }}>{item.qty}</td>
                <td style={{ ...cellStyle(rtl), textAlign: rtl ? "left" : "right" }}>{formatTND(item.unitPrice)}</td>
                <td style={{ ...cellStyle(rtl), textAlign: rtl ? "left" : "right" }}>{formatTND(item.lineTotal)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div style={{ display: "flex", justifyContent: rtl ? "flex-start" : "flex-end", marginTop: 30 }}>
        <div style={{ width: 320 }}>
          <TotalRow label={t("Subtotal")} value={formatTND(order.subtotal)} rtl={rtl} />
          <TotalRow label={t("Add-on discount")} value={`− ${formatTND(order.discount)}`} rtl={rtl} muted={order.discount === 0} />
          <TotalRow label={t("Delivery")} value={order.delivery === 0 ? t("Free delivery") : formatTND(order.delivery)} rtl={rtl} />
          <div style={{ ...rule, display: "flex", justifyContent: "space-between", paddingTop: 12, marginTop: 8, fontSize: 19, fontWeight: 600, color: "#a35f5f" }}>
            <span>{t("Invoice total")}</span>
            <span>{formatTND(order.total)}</span>
          </div>
          <div style={{ ...label, marginTop: 8, textAlign: rtl ? "right" : "left" }}>
            {t("Amount due")}: {formatTND(order.total)} · {t("Cash on delivery")}
          </div>
        </div>
      </div>

      <div
        style={{
          ...rule,
          marginTop: 70,
          paddingTop: 18,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          color: "#7b6a61",
          fontSize: 12,
        }}
      >
        <span>{t("Thank you for shopping with VELOURA")}</span>
        <span>hello@veloura.tn · +216 00 000 000</span>
      </div>
    </div>
  );
}

function cellStyle(rtl: boolean): CSSProperties {
  return { padding: "12px 10px", borderBottom: "1px solid #eee1d9", textAlign: rtl ? "right" : "left", verticalAlign: "top" };
}

function TotalRow({
  label: text,
  value,
  rtl,
  muted = false,
}: {
  label: string;
  value: string;
  rtl: boolean;
  muted?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: 20,
        padding: "4px 0",
        color: muted ? "#9b8b82" : "#33241f",
      }}
    >
      <span>{text}</span>
      <span style={{ textAlign: rtl ? "left" : "right" }}>{value}</span>
    </div>
  );
}
