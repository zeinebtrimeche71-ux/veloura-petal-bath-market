import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { InvoiceDocument } from "./InvoiceDocument";
import type { Order } from "@/lib/catalog-types";

const order: Order = {
  id: "ord_invoice",
  number: "VL-882311",
  invoiceNumber: "INV-0042",
  status: "pending",
  paymentStatus: "awaiting_collection",
  locale: "ar",
  paymentMethod: "cod",
  customerId: null,
  customer: {
    firstName: "Amira",
    lastName: "Ben Salah",
    email: "amira@example.com",
    phone: "+216 20 000 000",
    address: "12 Rue des Jasmins",
    city: "Tunis",
    postalCode: "1000",
    notes: "",
  },
  items: [
    {
      productId: "prd_rose",
      slug: "rose-soap",
      name: "Rose & Olive Soap",
      image: "/src/assets/soap.jpg",
      size: "110 g",
      unitPrice: 12.5,
      qty: 2,
      lineTotal: 25,
      promoEligible: true,
      i18n: { ar: { name: "صابون الورد وزيت الزيتون", size: "110 غ" } },
    },
  ],
  subtotal: 25,
  discount: 3.75,
  delivery: 0,
  total: 21.25,
  currency: "TND",
  addOnApplied: true,
  timeline: [],
  internalNote: "",
  trackingNumber: null,
  createdAt: "2026-11-21T10:00:00.000Z",
  updatedAt: "2026-11-21T10:00:00.000Z",
  isDemo: false,
};

describe("invoice document", () => {
  it("renders only saved order data in the saved language", () => {
    const markup = renderToStaticMarkup(<InvoiceDocument order={order} />);

    expect(markup).toContain("INV-0042");
    expect(markup).toContain("VL-882311");
    expect(markup).toContain("Amira Ben Salah");
    expect(markup).toContain("12 Rue des Jasmins");
    expect(markup).toContain("+216 20 000 000");
    expect(markup).toContain("صابون الورد وزيت الزيتون");
    expect(markup).toContain("25.000 TND".replace(".", ","));
    expect(markup).toContain("21.250 TND".replace(".", ","));
    expect(markup).toContain("direction:rtl");
    expect(markup).toContain("الدفع عند الاستلام");
    expect(markup).not.toContain("Credit card");
  });
});
