import type { Order } from "@/lib/catalog-types";

/**
 * Browser-side PDF renderer.
 *
 * The invoice is composed from the saved order snapshot only. html2canvas
 * renders the same React document used on screen, so Arabic shaping and RTL
 * tables are preserved in the PDF via the locally hosted Noto Naskh Arabic font.
 */
export async function generateInvoicePdf(
  order: Order,
  mode: "open" | "download",
): Promise<void> {
  const [{ default: html2canvas }, { jsPDF }, { createRoot }, React, { InvoiceDocument }] =
    await Promise.all([
      import("html2canvas"),
      import("jspdf"),
      import("react-dom/client"),
      import("react"),
      import("@/components/InvoiceDocument"),
    ]);

  await ensureArabicFont();

  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.position = "fixed";
  host.style.left = "-10000px";
  host.style.top = "0";
  host.style.width = "794px";
  host.style.pointerEvents = "none";
  document.body.appendChild(host);

  const root = createRoot(host);
  try {
    root.render(React.createElement(InvoiceDocument, { order }));
    await nextPaint();

    const target = host.firstElementChild as HTMLElement | null;
    if (!target) throw new Error("Invoice document did not render.");

    // html2canvas cannot parse oklch(), which the site theme uses throughout.
    // The invoice uses explicit hex colours, so temporarily swap those tokens
    // for a parseable colour while the canvas is captured, then restore the
    // original stylesheets exactly as they were.
    const restoreTheme = sanitizeThemeColors();
    let canvas: HTMLCanvasElement;
    try {
      canvas = await html2canvas(target, {
        scale: 1.5,
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
        windowWidth: 794,
        scrollX: 0,
        scrollY: -window.scrollY,
      });
    } finally {
      restoreTheme();
    }

    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const image = canvas.toDataURL("image/jpeg", 0.92);
    const pageWidth = 210;
    const pageHeight = 297;
    const imageHeight = (canvas.height * pageWidth) / canvas.width;

    let offset = 0;
    let remaining = imageHeight;
    pdf.addImage(image, "JPEG", 0, offset, pageWidth, imageHeight);
    remaining -= pageHeight;
    while (remaining > 0) {
      offset -= pageHeight;
      pdf.addPage();
      pdf.addImage(image, "JPEG", 0, offset, pageWidth, imageHeight);
      remaining -= pageHeight;
    }

    const filename = `${order.invoiceNumber || order.number}.pdf`;
    const blob = pdf.output("blob");
    const url = URL.createObjectURL(blob);

    if (mode === "open") {
      openInvoiceOverlay(url, filename);
    } else {
      triggerDownload(url, filename);
    }

    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } finally {
    root.unmount();
    host.remove();
  }
}

async function ensureArabicFont(): Promise<void> {
  if (typeof document === "undefined" || typeof FontFace === "undefined") return;
  if (document.fonts.check('16px "Noto Naskh Arabic"')) return;
  try {
    const font = new FontFace(
      "Noto Naskh Arabic",
      'url("/fonts/NotoNaskhArabic-Regular.ttf")',
    );
    document.fonts.add(await font.load());
  } catch {
    // The normal CSS font stack still renders Arabic if this preload fails.
  }
}

function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

/** Temporarily replace oklch() colours so html2canvas can parse the theme. */
function sanitizeThemeColors(): () => void {
  const restore: Array<() => void> = [];

  document.querySelectorAll("style, link[rel='stylesheet']").forEach((node) => {
    let cssText = "";
    if (node instanceof HTMLStyleElement) {
      cssText = node.textContent ?? "";
    } else if (node instanceof HTMLLinkElement && node.sheet) {
      try {
        cssText = Array.from(node.sheet.cssRules)
          .map((rule) => rule.cssText)
          .join("\n");
      } catch {
        // Cross-origin sheets cannot be read; they rarely define oklch tokens.
        return;
      }
    }
    if (!/oklch\(/i.test(cssText)) return;

    const safeStyle = document.createElement("style");
    safeStyle.setAttribute("data-veloura-invoice-theme", "true");
    safeStyle.textContent = cssText.replace(/oklch\([^)]*\)/gi, "#ffffff");
    node.parentNode?.insertBefore(safeStyle, node);

    if (node instanceof HTMLStyleElement) {
      const original = node.textContent;
      node.textContent = "";
      restore.push(() => {
        safeStyle.remove();
        node.textContent = original;
      });
    } else if (node instanceof HTMLLinkElement) {
      const originalDisabled = node.disabled;
      node.disabled = true;
      restore.push(() => {
        safeStyle.remove();
        node.disabled = originalDisabled;
      });
    }
  });

  return () => {
    for (let index = restore.length - 1; index >= 0; index -= 1) restore[index]?.();
  };
}

function openInvoiceOverlay(url: string, filename: string): void {
  const overlay = document.createElement("div");
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", filename);
  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "9999",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "rgba(20, 12, 10, 0.62)",
    padding: "24px",
  } satisfies Partial<CSSStyleDeclaration>);

  const panel = document.createElement("div");
  Object.assign(panel.style, {
    width: "min(100%, 980px)",
    height: "min(100%, 900px)",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    borderRadius: "16px",
    background: "#ffffff",
    boxShadow: "0 24px 80px rgba(0, 0, 0, 0.28)",
  } satisfies Partial<CSSStyleDeclaration>);

  const header = document.createElement("div");
  Object.assign(header.style, {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "16px",
    padding: "12px 18px",
    borderBottom: "1px solid #e7d9d0",
    color: "#33241f",
    fontFamily: "system-ui, sans-serif",
    fontSize: "14px",
    fontWeight: "600",
  } satisfies Partial<CSSStyleDeclaration>);

  const title = document.createElement("span");
  title.textContent = filename;

  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", "Close invoice");
  Object.assign(close.style, {
    border: "0",
    background: "transparent",
    color: "#7b6a61",
    cursor: "pointer",
    fontSize: "24px",
    lineHeight: "1",
  } satisfies Partial<CSSStyleDeclaration>);

  const iframe = document.createElement("iframe");
  iframe.src = url;
  iframe.title = filename;
  Object.assign(iframe.style, {
    flex: "1",
    width: "100%",
    border: "0",
    background: "#ffffff",
  } satisfies Partial<CSSStyleDeclaration>);

  const dismiss = () => {
    overlay.remove();
    URL.revokeObjectURL(url);
  };
  close.addEventListener("click", dismiss);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) dismiss();
  });

  header.append(title, close);
  panel.append(header, iframe);
  overlay.append(panel);
  document.body.append(overlay);
}

function triggerDownload(url: string, filename: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
