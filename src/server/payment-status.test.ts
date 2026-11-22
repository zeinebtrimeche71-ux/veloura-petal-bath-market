import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Order } from "@/lib/catalog-types";

const db = {
  orders: [] as Order[],
  commit: vi.fn(),
};

vi.mock("@/server/store", () => ({
  getDb: async () => db,
  commit: (value: unknown) => db.commit(value),
  resetDb: vi.fn(),
}));

import { changeOrderStatus, setOrderPayment } from "./admin-service";

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: "ord_test",
    number: "VL-TEST-0001",
    invoiceNumber: "INV-0001",
    status: "shipped",
    paymentStatus: "awaiting_collection",
    locale: "en",
    paymentMethod: "cod",
    customerId: null,
    customer: {
      firstName: "Test",
      lastName: "Customer",
      email: "test@example.com",
      phone: "+216 12 345 678",
      address: "1 Test Street",
      city: "Tunis",
      postalCode: "1000",
      notes: "",
    },
    items: [],
    subtotal: 10,
    discount: 0,
    delivery: 0,
    total: 10,
    currency: "TND",
    addOnApplied: false,
    timeline: [],
    internalNote: "",
    trackingNumber: null,
    createdAt: "2026-11-21T10:00:00.000Z",
    updatedAt: "2026-11-21T10:00:00.000Z",
    isDemo: false,
    ...overrides,
  };
}

describe("cash collection status", () => {
  beforeEach(() => {
    db.orders = [makeOrder()];
    db.commit.mockClear();
  });

  it("starts from awaiting collection and records received cash", async () => {
    const received = await setOrderPayment("ord_test", true);
    expect(received.ok).toBe(true);
    if (received.ok) expect(received.order.paymentStatus).toBe("paid");

    const awaiting = await setOrderPayment("ord_test", false);
    expect(awaiting.ok).toBe(true);
    if (awaiting.ok) expect(awaiting.order.paymentStatus).toBe("awaiting_collection");
    expect(db.commit).toHaveBeenCalledTimes(2);
  });

  it("marks cash paid when an awaiting order is delivered", async () => {
    const result = await changeOrderStatus("ord_test", "delivered", "");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.order.status).toBe("delivered");
      expect(result.order.paymentStatus).toBe("paid");
    }
  });

  it("keeps cancelled unpaid cash orders awaiting collection", async () => {
    db.orders = [makeOrder({ status: "confirmed" })];
    const result = await changeOrderStatus("ord_test", "cancelled", "Customer changed their mind");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.order.paymentStatus).toBe("awaiting_collection");
  });
});
