import { createContext, useContext, useMemo, type ReactNode } from "react";

import type { Catalog, Product } from "./catalog-types";

type CatalogContextValue = Catalog & {
  /** Active products shown in the shop (the add-on product is hidden). */
  visibleProducts: Product[];
  bySlug: Map<string, Product>;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ value, children }: { value: Catalog; children: ReactNode }) {
  const enriched = useMemo<CatalogContextValue>(() => {
    const bySlug = new Map(value.products.map((product) => [product.slug, product]));
    return {
      ...value,
      visibleProducts: value.products.filter((product) => product.visible),
      bySlug,
    };
  }, [value]);

  return <CatalogContext.Provider value={enriched}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error("useCatalog must be used inside <CatalogProvider>");
  return catalog;
}

export function useProduct(slug: string): Product | undefined {
  return useCatalog().bySlug.get(slug);
}
