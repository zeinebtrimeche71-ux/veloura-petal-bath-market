import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { computeTotals, type Line, type Totals } from "./pricing";
import { useCatalog } from "./catalog";

type Ctx = {
  lines: Line[];
  wishlist: string[];
  add: (slug: string, qty?: number) => boolean;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
  toggleWish: (slug: string) => void;
  count: number;
  totals: Totals;
};

const CartCtx = createContext<Ctx | null>(null);

const CART_KEY = "veloura-cart";
const WISH_KEY = "veloura-wish";

export function CartProvider({ children }: { children: ReactNode }) {
  const catalog = useCatalog();
  const [lines, setLines] = useState<Line[]>([]);
  const [wishlist, setWish] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const storedLines = JSON.parse(localStorage.getItem(CART_KEY) ?? "[]") as Line[];
      const storedWish = JSON.parse(localStorage.getItem(WISH_KEY) ?? "[]") as string[];
      if (Array.isArray(storedLines)) {
        setLines(
          storedLines.filter(
            (line) =>
              line && typeof line.slug === "string" && Number.isFinite(line.qty) && line.qty > 0,
          ),
        );
      }
      if (Array.isArray(storedWish)) {
        setWish(storedWish.filter((slug) => typeof slug === "string"));
      }
    } catch {
      // A corrupted cart should never block the store.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(CART_KEY, JSON.stringify(lines));
    localStorage.setItem(WISH_KEY, JSON.stringify(wishlist));
  }, [lines, wishlist, ready]);

  const totals = useMemo(
    () => computeTotals(lines, (slug) => catalog.bySlug.get(slug), catalog.settings),
    [lines, catalog],
  );

  const add = (slug: string, qty = 1) => {
    const product = catalog.bySlug.get(slug);
    if (!product || product.stock <= 0) return false;
    setLines((current) => {
      const existing = current.find((line) => line.slug === slug);
      const nextQty = Math.min(product.stock, (existing?.qty ?? 0) + qty);
      if (existing) {
        return current.map((line) => (line.slug === slug ? { ...line, qty: nextQty } : line));
      }
      return [...current, { slug, qty: nextQty }];
    });
    return true;
  };

  const setQty = (slug: string, qty: number) => {
    const product = catalog.bySlug.get(slug);
    const max = product?.stock ?? 0;
    setLines((current) => {
      if (qty <= 0) return current.filter((line) => line.slug !== slug);
      return current.map((line) =>
        line.slug === slug ? { ...line, qty: Math.min(qty, max) } : line,
      );
    });
  };

  const remove = (slug: string) =>
    setLines((current) => current.filter((line) => line.slug !== slug));

  const clear = () => setLines([]);

  const toggleWish = (slug: string) =>
    setWish((current) =>
      current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug],
    );

  return (
    <CartCtx.Provider
      value={{
        lines,
        wishlist,
        add,
        setQty,
        remove,
        clear,
        toggleWish,
        count: lines.reduce((total, line) => total + line.qty, 0),
        totals,
      }}
    >
      {children}
    </CartCtx.Provider>
  );
}

export function useCart() {
  const cart = useContext(CartCtx);
  if (!cart) throw new Error("useCart must be used inside <CartProvider>");
  return cart;
}
