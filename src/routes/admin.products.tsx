import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Boxes,
  Copy,
  Eye,
  EyeOff,
  Package,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  type Category,
  type Product,
  type ProductStatus,
} from "@/lib/catalog-types";
import {
  adminCategoriesQuery,
  adminProductsQuery,
  type ProductFilters,
} from "@/lib/admin-queries";
import { localizeCategory } from "@/i18n/localize";
import { T, useI18n } from "@/i18n/I18nProvider";
import { formatTND } from "@/lib/products";
import { ProductEditor } from "@/components/admin/ProductEditor";
import {
  Badge,
  EmptyState,
  PageHeader,
  Panel,
  SearchField,
  StockBadge,
  TableSkeleton,
} from "@/components/admin/ui";
import {
  adminDeleteProductFn,
  adminDuplicateProductFn,
  adminSetProductStatusFn,
  adminSetStockFn,
} from "@/functions/admin";

type ProductsSearch = {
  q?: string;
  category?: Category | "all";
  status?: ProductStatus | "all";
  sort?: ProductFilters["sort"];
  lowStock?: "1";
  new?: "1";
};

/** Explicit `undefined` removes a search param instead of serializing it. */
type SearchPatch<T> = { [K in keyof T]?: T[K] | undefined };

function applySearchPatch<T extends object>(current: T, patch: SearchPatch<T>): T {
  const next = { ...(current as Record<string, unknown>) };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  return next as T;
}

const CATEGORY_OPTIONS_FILTERS = {
  q: "",
  status: "all" as const,
  parent: "all" as const,
  featured: "all" as const,
  sort: "order" as const,
  page: 1,
  pageSize: 100,
};

export const Route = createFileRoute("/admin/products")({
  validateSearch: (search: Record<string, unknown>): ProductsSearch => ({
    ...(typeof search['q'] === "string" && search['q'] ? { q: search['q'] } : {}),
    ...(typeof search['category'] === "string" && search['category']
      ? { category: search['category'] as Category }
      : {}),
    ...(search['status'] === "active" || search['status'] === "draft" || search['status'] === "archived"
      ? { status: search['status'] as ProductStatus }
      : {}),
    ...(typeof search['sort'] === "string" ? { sort: search['sort'] as ProductFilters["sort"] } : {}),
    ...(search['lowStock'] === "1" ? { lowStock: "1" as const } : {}),
    ...(search['new'] === "1" ? { new: "1" as const } : {}),
  }),
  component: AdminProducts,
});

function AdminProducts() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const { locale, t } = useI18n();
  const { data: categoryData } = useQuery(adminCategoriesQuery(CATEGORY_OPTIONS_FILTERS));
  const categories = categoryData?.rows ?? [];
  const [term, setTerm] = useState(search.q ?? "");
  const [editing, setEditing] = useState<Product | null>(null);
  const [editorOpen, setEditorOpen] = useState(search.new === "1");
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});

  const filters: ProductFilters = {
    q: search.q ?? "",
    category: search.category ?? "all",
    status: search.status ?? "all",
    sort: search.sort ?? "updated",
    lowStockOnly: search.lowStock === "1",
  };

  const { data, isLoading, isError, refetch } = useQuery({
    ...adminProductsQuery(filters),
    placeholderData: keepPreviousData,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
    await queryClient.invalidateQueries({ queryKey: ["storefront"] });
  };

  const duplicate = useMutation({
    mutationFn: (id: string) => adminDuplicateProductFn({ data: { id } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Draft copy created");
      await invalidate();
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => adminDeleteProductFn({ data: { id } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Product deleted");
      setDeleting(null);
      await invalidate();
    },
  });

  const setStatus = useMutation({
    mutationFn: (input: { id: string; status: ProductStatus }) =>
      adminSetProductStatusFn({ data: input }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`Product is now ${result.product.status}`);
      await invalidate();
    },
  });

  const setStock = useMutation({
    mutationFn: (input: { id: string; stock: string }) =>
      adminSetStockFn({ data: { id: input.id, stock: Number(input.stock) } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Stock updated");
      await invalidate();
    },
    onSettled: (_, __, variables) => {
      setStockDrafts((current) => {
        const next = { ...current };
        delete next[variables.id];
        return next;
      });
    },
  });

  const update = (patch: SearchPatch<ProductsSearch>) => {
    const next = applySearchPatch(search, patch);
    navigate({ to: "/admin/products", search: next, replace: true });
  };

  const openCreate = () => {
    setEditing(null);
    setEditorOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    setEditorOpen(true);
  };

  const closeEditor = (open: boolean) => {
    setEditorOpen(open);
    if (!open && search.new === "1") update({ new: undefined });
  };

  return (
    <>
      <PageHeader
        eyebrow="Commerce"
        title="Products"
        description="The catalogue behind every VELOURA ritual. Pricing, stock and promo rules all live here."
        actions={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground h-9 px-4 text-sm hover:bg-primary/90"
          >
            <Plus className="size-4" /> New product
          </button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 mb-4">
        <Summary icon={Package} label="Products" value={data?.length ?? 0} />
        <Summary
          icon={Boxes}
          label="Low stock"
          value={data?.filter((product) => product.stock <= product.lowStockThreshold).length ?? 0}
          tone="warning"
        />
        <Summary
          icon={Eye}
          label="Visible in shop"
          value={data?.filter((product) => product.visible && product.status === "active").length ?? 0}
          tone="success"
        />
        <Summary
          icon={Star}
          label="Promo eligible"
          value={data?.filter((product) => product.promoEligible).length ?? 0}
          tone="primary"
        />
      </div>

      <Panel bodyClassName="p-0">
        <div className="flex flex-col gap-3 p-4 border-b border-border/70 lg:flex-row lg:items-center">
          <form
            className="flex-1 min-w-0 flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              update({ q: term.trim() });
            }}
          >
            <SearchField value={term} onChange={setTerm} placeholder="Name, slug or description…" />
            <button className="rounded-xl bg-primary text-primary-foreground h-9 px-3 shrink-0">
              <Search className="size-4" />
            </button>
          </form>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <select
              value={search.category ?? "all"}
              onChange={(event) => update({ category: event.target.value as ProductsSearch["category"] })}
              className="rounded-xl border border-border bg-background h-9 px-3 outline-none"
            >
              <option value="all"><T>All categories</T></option>
              {categories.map((category) => {
                const localized = localizeCategory(category, locale);
                return (
                  <option key={category.id} value={category.id}>
                    {category.parentId ? "↳ " : ""}
                    {localized.name}
                    {category.active ? "" : ` (${t("Inactive")})`}
                  </option>
                );
              })}
            </select>
            <select
              value={search.status ?? "all"}
              onChange={(event) => update({ status: event.target.value as ProductsSearch["status"] })}
              className="rounded-xl border border-border bg-background h-9 px-3 outline-none"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
            <select
              value={search.sort ?? "updated"}
              onChange={(event) => update({ sort: event.target.value as ProductFilters["sort"] })}
              className="rounded-xl border border-border bg-background h-9 px-3 outline-none"
            >
              <option value="updated">Recently updated</option>
              <option value="name">Name A–Z</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="stock-asc">Stock: lowest first</option>
            </select>
            <button
              onClick={() => update({ lowStock: search.lowStock === "1" ? undefined : "1" })}
              className={`rounded-xl border h-9 px-3 ${
                search.lowStock === "1"
                  ? "border-primary bg-secondary text-primary"
                  : "border-border hover:border-primary/40"
              }`}
            >
              Low stock
            </button>
          </div>
        </div>

        {isError ? (
          <EmptyState
            icon={Package}
            title="Products could not be loaded"
            action={
              <button
                onClick={() => refetch()}
                className="rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm"
              >
                Try again
              </button>
            }
          />
        ) : isLoading ? (
          <TableSkeleton rows={8} cols={6} />
        ) : !data?.length ? (
          <EmptyState
            icon={Boxes}
            title="No products found"
            description="Create your first product or clear the filters."
            action={
              <button
                onClick={openCreate}
                className="rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm"
              >
                New product
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[960px]">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground border-b border-border/70">
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium text-right">Price</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {data.map((product) => {
                  const stockDraft = stockDrafts[product.id] ?? String(product.stock);
                  return (
                    <tr key={product.id} className="hover:bg-secondary/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={product.image}
                            alt=""
                            width={44}
                            height={44}
                            className="size-11 rounded-lg object-cover bg-cream shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-medium truncate">{product.name}</p>
                            <p className="text-xs text-muted-foreground truncate">/{product.slug}</p>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {product.tags.map((tag) => (
                                <Badge key={tag} tone="primary" className="text-[0.65rem]">
                                  {tag}
                                </Badge>
                              ))}
                              {product.promoEligible && (
                                <Badge tone="info" className="text-[0.65rem]">
                                  promo
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {(() => {
                          const category = categories.find((item) => item.id === product.category);
                          return category ? localizeCategory(category, locale).name : product.category;
                        })()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <p className="font-medium tabular-nums">{formatTND(product.price)}</p>
                        {product.compareAtPrice !== null && (
                          <p className="text-xs text-muted-foreground line-through">
                            {formatTND(product.compareAtPrice)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={stockDraft}
                            onChange={(event) =>
                              setStockDrafts((current) => ({
                                ...current,
                                [product.id]: event.target.value,
                              }))
                            }
                            onBlur={() => {
                              if (stockDraft !== String(product.stock)) {
                                setStock.mutate({ id: product.id, stock: stockDraft });
                              }
                            }}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") event.currentTarget.blur();
                            }}
                            className="w-16 rounded-lg border border-input bg-background px-2 h-8 text-sm tabular-nums outline-none focus:border-primary"
                            aria-label={`Stock for ${product.name}`}
                          />
                          <StockBadge stock={product.stock} threshold={product.lowStockThreshold} />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <select
                            value={product.status}
                            onChange={(event) =>
                              setStatus.mutate({
                                id: product.id,
                                status: event.target.value as ProductStatus,
                              })
                            }
                            className="rounded-lg border border-border bg-background px-2 h-8 text-xs capitalize outline-none"
                          >
                            <option value="active">Active</option>
                            <option value="draft">Draft</option>
                            <option value="archived">Archived</option>
                          </select>
                          {!product.visible && (
                            <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
                              <EyeOff className="size-3" /> Hidden
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <IconButton label="Edit" onClick={() => openEdit(product)}>
                            <Pencil className="size-4" />
                          </IconButton>
                          <IconButton
                            label="Duplicate"
                            onClick={() => duplicate.mutate(product.id)}
                          >
                            <Copy className="size-4" />
                          </IconButton>
                          <IconButton label="Delete" danger onClick={() => setDeleting(product)}>
                            <Trash2 className="size-4" />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <ProductEditor
        product={editing}
        categories={categories}
        open={editorOpen}
        onOpenChange={closeEditor}
      />

      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the product from the catalogue. Past orders keep their item snapshots, so
              their totals stay correct. If this product is the add-on, the promo unlock is disabled.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep product</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleting && remove.mutate(deleting.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {remove.isPending ? "Deleting…" : "Delete product"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function IconButton({
  label,
  onClick,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`grid size-8 place-items-center rounded-lg border border-transparent hover:bg-secondary ${
        danger ? "text-muted-foreground hover:text-destructive" : "text-muted-foreground hover:text-primary"
      }`}
    >
      {children}
    </button>
  );
}

function Summary({
  icon: Icon,
  label,
  value,
  tone = "neutral",
}: {
  icon: typeof Package;
  label: string;
  value: number;
  tone?: "neutral" | "warning" | "success" | "primary";
}) {
  const tones = {
    neutral: "text-muted-foreground bg-muted",
    warning: "text-amber-700 bg-amber-100",
    success: "text-emerald-700 bg-emerald-100",
    primary: "text-primary bg-secondary",
  };
  return (
    <div className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3 shadow-sm">
      <span className={`grid size-9 place-items-center rounded-xl ${tones[tone]}`}>
        <Icon className="size-4" />
      </span>
      <div>
        <p className="font-display text-2xl leading-none">{value}</p>
        <p className="text-xs text-muted-foreground mt-1">{label}</p>
      </div>
    </div>
  );
}
