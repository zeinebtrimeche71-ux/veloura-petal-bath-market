import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo } from "react";

import { type Category, type CategoryInfo } from "@/lib/catalog-types";
import {
  categoryBranchIds,
  childCategories,
  findCategoryBySlugOrId,
  topLevelCategories,
} from "@/lib/categories";
import { useCatalog } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";
import { PageHero } from "@/components/PageHero";
import { canonicalHead, noIndex, seo, seoExact, shopCategoryPath, socialMeta, webUrl } from "@/lib/seo";
import { T, useI18n } from "@/i18n/I18nProvider";
import { translate } from "@/i18n/translate";
import { localizeCategory, localizeProduct } from "@/i18n/localize";
import type { Locale } from "@/i18n/types";

const SORTS = ["featured", "price-asc", "price-desc", "name", "newest", "rating"] as const;
type Sort = (typeof SORTS)[number];

type ShopSearch = { q?: string; category?: Category; sort?: Sort };

export const Route = createFileRoute("/shop")({
  validateSearch: (search: Record<string, unknown>): ShopSearch => ({
    ...(typeof search['q'] === "string" && search['q'] ? { q: search['q'] } : {}),
    ...(typeof search['category'] === "string" && search['category']
      ? { category: search['category'] as Category }
      : {}),
    ...(typeof search['sort'] === "string" && SORTS.includes(search['sort'] as Sort)
      ? { sort: search['sort'] as Sort }
      : {}),
  }),
  head: ({ matches }) => {
    const rootMatch = matches[0] as
      | { loaderData?: { locale?: Locale; origin?: string; catalog?: { categories?: CategoryInfo[] } } }
      | undefined;
    const shopMatch = matches[matches.length - 1] as { search?: unknown } | undefined;
    const locale = rootMatch?.loaderData?.locale ?? "en";
    const search = shopMatch?.search as ShopSearch | undefined;
    const requestedCategory = search?.category;
    const category = requestedCategory
      ? findCategoryBySlugOrId(rootMatch?.loaderData?.catalog?.categories ?? [], requestedCategory)
      : undefined;
    const localized = category ? localizeCategory(category, locale) : undefined;
    const page = localized
      ? seoExact(
          localized.seoTitle || localized.name,
          localized.seoDescription || localized.blurb,
        )
      : seo(
          translate(locale, "Shop"),
          translate(
            locale,
            "Shop VELOURA natural soaps, bath salts, face care, body care and gift sets. Prices in TND, free delivery.",
          ),
        );
    const origin = rootMatch?.loaderData?.origin;
    const shouldIndex = !search?.q && (!requestedCategory || Boolean(category));
    const url = origin && new URL(category ? shopCategoryPath(category.slug) : "/shop", origin).href;
    const canonical = shouldIndex && url ? canonicalHead(url) : undefined;
    return {
      links: canonical?.links,
      meta: [
        ...page.meta,
        ...socialMeta(category ? webUrl(category.image, origin) : undefined),
        ...(canonical?.meta ?? []),
        ...(!shouldIndex ? [noIndex] : []),
      ],
    };
  },
  component: Shop,
});

function Shop() {
  const { q, category, sort = "featured" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { visibleProducts, categories } = useCatalog();
  const { t, locale } = useI18n();

  const localizedProducts = useMemo(
    () => visibleProducts.map((product) => localizeProduct(product, locale)),
    [visibleProducts, locale],
  );
  const activeCategory = category
    ? findCategoryBySlugOrId(categories, category)
    : undefined;

  useEffect(() => {
    if (!category || activeCategory) return;
    navigate({
      to: "/shop",
      search: { ...(q ? { q } : {}), ...(sort !== "featured" ? { sort } : {}) },
      replace: true,
    });
  }, [activeCategory, category, navigate, q, sort]);

  const allowedCategoryIds = activeCategory
    ? categoryBranchIds(categories, activeCategory.id)
    : null;

  const list = useMemo(() => {
    const filtered = localizedProducts.filter(
      (product) =>
        (!allowedCategoryIds || allowedCategoryIds.has(product.category)) &&
        (!q || `${product.name} ${product.short} ${product.description}`.toLowerCase().includes(q.toLowerCase())),
    );
    const sorted = [...filtered];
    switch (sort) {
      case "price-asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "name":
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "newest":
        sorted.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        break;
      case "rating":
        sorted.sort((a, b) => b.rating - a.rating);
        break;
      default:
        sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return sorted;
  }, [allowedCategoryIds, localizedProducts, q, sort]);

  const pill = "rounded-full px-5 py-2 border border-border transition-colors";
  const childPill = "rounded-full px-3 py-1.5 border border-border text-sm transition-colors";
  const rootCategories = topLevelCategories(categories);
  const childOptions = activeCategory
    ? childCategories(
        categories,
        activeCategory.parentId ?? activeCategory.id,
      )
    : [];

  return (
    <>
      <PageHero
        eyebrow="The collection"
        title="Shop VELOURA"
        text="Every product is handmade with natural ingredients. Free delivery on all orders."
      />
      <div className="container-v py-12">
        <div className="flex flex-wrap gap-2 justify-center mb-8">
          <Link
            to="/shop"
            search={q ? { q } : {}}
            className={`${pill} ${!category ? "bg-primary text-primary-foreground" : "bg-card"}`}
          >
            <T>All</T>
          </Link>
          {rootCategories.map((item) => (
            <Link
              key={item.id}
              to="/shop"
              search={{ ...(q ? { q } : {}), category: item.slug }}
              className={`${pill} ${activeCategory?.id === item.id ? "bg-primary text-primary-foreground" : "bg-card"}`}
            >
              {localizeCategory(item, locale).name}
            </Link>
          ))}
          {childOptions.map((item) => (
            <Link
              key={item.id}
              to="/shop"
              search={{ ...(q ? { q } : {}), category: item.slug }}
              className={`${childPill} ${activeCategory?.id === item.id ? "bg-secondary text-primary" : "bg-card text-muted-foreground"}`}
            >
              {localizeCategory(item, locale).name}
            </Link>
          ))}
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-4 justify-between mb-8 rounded-3xl bg-card border border-border p-4">
          <form
            className="flex items-center gap-2 flex-1"
            onSubmit={(event) => {
              event.preventDefault();
              const value = new FormData(event.currentTarget).get("q");
              navigate({
                to: "/shop",
                search: {
                  ...(category ? { category } : {}),
                  ...(typeof value === "string" && value.trim() ? { q: value.trim() } : {}),
                  ...(sort !== "featured" ? { sort } : {}),
                },
              });
            }}
          >
            <Search className="size-4 text-muted-foreground shrink-0" />
            <input
              name="q"
              defaultValue={q ?? ""}
              placeholder={t("Search soaps, salts, serums…")}
              className="bg-transparent outline-none w-full text-sm"
              aria-label={t("Search the collection")}
            />
            <button className="text-sm text-primary shrink-0"><T>Search</T></button>
          </form>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:inline">
              {list.length} {t(list.length === 1 ? "product" : "products")}
            </span>
            <label className="flex items-center gap-2 text-sm">
              <SlidersHorizontal className="size-4 text-muted-foreground" />
              <select
                value={sort}
                onChange={(event) =>
                  navigate({
                    to: "/shop",
                    search: {
                      ...(q ? { q } : {}),
                      ...(category ? { category } : {}),
                      ...(event.target.value !== "featured" ? { sort: event.target.value as Sort } : {}),
                    },
                  })
                }
                className="bg-transparent outline-none cursor-pointer"
                aria-label={t("Sort products")}
              >
                <option value="featured"><T>Featured</T></option>
                <option value="newest"><T>Newest</T></option>
                <option value="price-asc"><T>Price: low to high</T></option>
                <option value="price-desc"><T>Price: high to low</T></option>
                <option value="rating"><T>Top rated</T></option>
                <option value="name"><T>Name A–Z</T></option>
              </select>
            </label>
          </div>
        </div>

        {(q || category) && (
          <div className="flex flex-wrap items-center gap-2 mb-6 justify-center">
            <span className="text-muted-foreground text-sm"><T>Filters:</T></span>
            {q && (
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-sm">
                “{q}”
                <Link to="/shop" search={category ? { category } : {}} aria-label={t("Clear search")}>
                  <X className="size-3.5" />
                </Link>
              </span>
            )}
            {activeCategory && (
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-sm">
                {localizeCategory(activeCategory, locale).name}
                <Link to="/shop" search={q ? { q } : {}} aria-label={t("Clear category")}>
                  <X className="size-3.5" />
                </Link>
              </span>
            )}
          </div>
        )}

        {list.length ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {list.map((product) => (
              <ProductCard key={product.slug} p={product} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-2xl font-display"><T>No products found</T></p>
            <p className="text-muted-foreground mt-2"><T>Try another search or browse the full collection.</T></p>
            <Link to="/shop" className="btn-outline mt-6">
              <T>Clear filters</T>
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
