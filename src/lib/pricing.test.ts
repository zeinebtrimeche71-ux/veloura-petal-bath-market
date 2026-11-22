import { describe, expect, it } from "vitest";
import { computeTotals } from "./pricing";

describe("cart pricing", () => {
  it("gives no discount without the add-on", () => {
    expect(computeTotals([{ slug: "rose-clay-soap", qty: 2 }]).discount).toBe(0);
  });
  it("adding the add-on gives 15% off eligible products only", () => {
    const t = computeTotals([{ slug: "rose-clay-soap", qty: 2 }, { slug: "radiant-rose-serum", qty: 1 }, { slug: "petal-mini-soap", qty: 1 }]);
    expect(t.discount).toBeCloseTo(5.4);
    expect(t.total).toBeCloseTo(36 + 69 + 9 - 5.4);
  });
  it("delivery is always free", () => {
    expect(computeTotals([{ slug: "self-care-set", qty: 1 }]).delivery).toBe(0);
  });
});
