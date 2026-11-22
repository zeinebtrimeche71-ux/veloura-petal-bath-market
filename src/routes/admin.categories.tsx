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
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  adminCategoriesQuery,
  type CategoryFilters,
} from "@/lib/admin-queries";
import { CategoryEditor } from "@/components/admin/CategoryEditor";
import {
  Badge,
  EmptyState,
  PageHeader,
  Pagination,
  Panel,
  SearchField,
  TableSkeleton,
} from "@/components/admin/ui";
import { T, useI18n } from "@/i18n/I18nProvider";
import { localizeCategory } from "@/i18n/localize";
import { translate } from "@/i18n/translate";
import type { Locale } from "@/i18n/types";
import { categoryBranchIds } from "@/lib/categories";
import type { AdminCategory } from "@/server/category-service";
import {
  adminDeleteCategoryFn,
  adminMoveCategoryFn,
  adminSetCategoryFeaturedFn,
  adminSetCategoryStatusFn,
} from "@/functions/admin";

type CategoriesSearch = {
  q?: string;
  status?: CategoryFilters["status"];
  parent?: CategoryFilters["parent"];
  featured?: CategoryFilters["featured"];
  sort?: CategoryFilters["sort"];
  page?: number;
  new?: "1";
};

type SearchPatch<T> = { [K in keyof T]?: T[K] | undefined };

const ALL_CATEGORY_FILTERS: CategoryFilters = {
  q: "",
  status: "all",
  parent: "all",
  featured: "all",
  sort: "order",
  page: 1,
  pageSize: 100,
};

function applySearchPatch<T extends object>(current: T, patch: SearchPatch<T>): T {
  const next = { ...(current as Record<string, unknown>) };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  return next as T;
}

export const Route = createFileRoute("/admin/categories")({
  validateSearch: (search: Record<string, unknown>): CategoriesSearch => ({
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {}),
    ...(search["status"] === "active" || search["status"] === "inactive"
      ? { status: search["status"] }
      : {}),
    ...(search["parent"] === "top" || search["parent"] === "child" ? { parent: search["parent"] } : {}),
    ...(search["featured"] === "featured" || search["featured"] === "standard"
      ? { featured: search["featured"] }
      : {}),
    ...(search["sort"] === "name" ||
    search["sort"] === "newest" ||
    search["sort"] === "products" ||
    search["sort"] === "order"
      ? { sort: search["sort"] }
      : {}),
    ...(typeof search["page"] === "number" && Number.isInteger(search["page"]) && search["page"] > 0
      ? { page: search["page"] }
      : {}),
    ...(search["new"] === "1" ? { new: "1" as const } : {}),
  }),
  head: ({ matches }) => {
    const locale = (matches[0]?.loaderData as { locale?: Locale } | undefined)?.locale ?? "en";
    return {
      meta: [{ title: `${translate(locale, "Categories")} | VELOURA atelier` }],
    };
  },
  component: AdminCategories,
});

function AdminCategories() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const { locale, t, formatDateOnly } = useI18n();

  const [term, setTerm] = useState(search.q ?? "");
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [editorOpen, setEditorOpen] = useState(search.new === "1");
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const [reassignProductsTo, setReassignProductsTo] = useState("");
  const [reassignChildrenTo, setReassignChildrenTo] = useState("");

  const filters: CategoryFilters = {
    q: search.q ?? "",
    status: search.status ?? "all",
    parent: search.parent ?? "all",
    featured: search.featured ?? "all",
    sort: search.sort ?? "order",
    page: search.page ?? 1,
    pageSize: 10,
  };

  const { data, isLoading, isError, refetch } = useQuery({
    ...adminCategoriesQuery(filters),
    placeholderData: keepPreviousData,
  });
  const { data: allData } = useQuery(adminCategoriesQuery(ALL_CATEGORY_FILTERS));
  const allCategories = allData?.rows ?? [];

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
    await queryClient.invalidateQueries({ queryKey: ["storefront"] });
  };

  const update = (patch: SearchPatch<CategoriesSearch>) => {
    navigate({ to: "/admin/categories", search: applySearchPatch(search, patch), replace: true });
  };

  const openCreate = () => {
    setEditing(null);
    setEditorOpen(true);
  };

  const openEdit = (category: AdminCategory) => {
    setEditing(category);
    setEditorOpen(true);
  };

  const closeEditor = (open: boolean) => {
    setEditorOpen(open);
    if (!open && search.new === "1") update({ new: undefined });
  };

  const statusMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      adminSetCategoryStatusFn({ data: { id, active } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(t("Category status updated"));
      await invalidate();
    },
  });

  const featuredMutation = useMutation({
    mutationFn: ({ id, featured }: { id: string; featured: boolean }) =>
      adminSetCategoryFeaturedFn({ data: { id, featured } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(t("Category updated"));
      await invalidate();
    },
  });

  const moveMutation = useMutation({
    mutationFn: ({ id, direction }: { id: string; direction: -1 | 1 }) =>
      adminMoveCategoryFn({ data: { id, direction } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      await invalidate();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => {
      if (!deleting) throw new Error(t("Category not found."));
      return adminDeleteCategoryFn({
        data: {
          id: deleting.id,
          reassignProductsTo: deleting.productCount ? reassignProductsTo : null,
          reassignChildrenTo: deleting.childCount
            ? reassignChildrenTo === "__top__"
              ? null
              : reassignChildrenTo
            : null,
        },
      });
    },
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const parts = [
        t("Category deleted"),
        result.productCount ? t("{count} products reassigned", { count: result.productCount }) : "",
        result.childCount ? t("{count} subcategories moved", { count: result.childCount }) : "",
      ].filter(Boolean);
      toast.success(parts.join(" · "));
      setDeleting(null);
      await invalidate();
    },
  });

  const branch = deleting ? categoryBranchIds(allCategories, deleting.id) : new Set<string>();
  const reassignOptions = allCategories.filter((category) => !branch.has(category.id));
  const canDelete =
    Boolean(deleting) &&
    (!deleting!.productCount || Boolean(reassignProductsTo)) &&
    (!deleting!.childCount || Boolean(reassignChildrenTo));

  const openDelete = (category: AdminCategory) => {
    setDeleting(category);
    setReassignProductsTo("");
    setReassignChildrenTo("");
  };

  const localized = (category: AdminCategory) => localizeCategory(category, locale);
  const activeCount = allCategories.filter((category) => category.active).length;
  const childCount = allCategories.filter((category) => category.parentId).length;

  return (
    <>
      <PageHeader
        eyebrow={t("Commerce")}
        title={t("Categories")}
        description={t("Organise the catalogue, subcategories and storefront navigation.")}
        actions={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground h-9 px-4 text-sm hover:bg-primary/90"
          >
            <Plus className="size-4" /> <T>Add new category</T>
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        {[
          { label: "Total categories", value: allCategories.length },
          { label: "Active", value: activeCount },
          { label: "Subcategories", value: childCount },
        ].map((stat) => (
          <Panel key={stat.label} className="p-4">
            <p className="text-xs text-muted-foreground">{t(stat.label)}</p>
            <p className="font-display text-2xl mt-1 tabular-nums">{stat.value}</p>
          </Panel>
        ))}
      </div>

      <Panel bodyClassName="p-0">
        <div className="flex flex-col gap-3 p-4 border-b border-border/70 lg:flex-row lg:items-center">
          <form
            className="flex-1 min-w-0 flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              update({ q: term.trim() || undefined, page: 1 });
            }}
          >
            <SearchField
              value={term}
              onChange={setTerm}
              placeholder={t("Search name, slug or description…")}
            />
            <button className="rounded-xl bg-primary text-primary-foreground h-9 px-3 shrink-0" aria-label={t("Search")}>
              <Search className="size-4" />
            </button>
          </form>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <select
              value={filters.status}
              onChange={(event) => update({ status: event.target.value as CategoriesSearch["status"], page: 1 })}
              className="rounded-xl border border-border bg-background h-9 px-3 outline-none"
            >
              <option value="all"><T>All statuses</T></option>
              <option value="active"><T>Active</T></option>
              <option value="inactive"><T>Inactive</T></option>
            </select>
            <select
              value={filters.parent}
              onChange={(event) => update({ parent: event.target.value as CategoriesSearch["parent"], page: 1 })}
              className="rounded-xl border border-border bg-background h-9 px-3 outline-none"
            >
              <option value="all"><T>All categories</T></option>
              <option value="top"><T>Top-level</T></option>
              <option value="child"><T>Subcategories</T></option>
            </select>
            <select
              value={filters.featured}
              onChange={(event) => update({ featured: event.target.value as CategoriesSearch["featured"], page: 1 })}
              className="rounded-xl border border-border bg-background h-9 px-3 outline-none"
            >
              <option value="all"><T>All</T></option>
              <option value="featured"><T>Featured</T></option>
              <option value="standard"><T>Standard</T></option>
            </select>
            <select
              value={filters.sort}
              onChange={(event) => update({ sort: event.target.value as CategoriesSearch["sort"], page: 1 })}
              className="rounded-xl border border-border bg-background h-9 px-3 outline-none"
            >
              <option value="order"><T>Display order</T></option>
              <option value="name"><T>Name A–Z</T></option>
              <option value="newest"><T>Newest</T></option>
              <option value="products"><T>Most products</T></option>
            </select>
          </div>
        </div>

        {isError ? (
          <div className="p-6 text-center text-sm text-destructive">
            <T>We couldn't load categories. Please try again.</T>
          </div>
        ) : isLoading ? (
          <TableSkeleton />
        ) : !data?.rows.length ? (
          <EmptyState
            icon={Plus}
            title={t("No categories found")}
            description={t("Add a category or clear your filters.")}
            action={
              <button
                onClick={openCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground h-9 px-4 text-sm hover:bg-primary/90"
              >
                <Plus className="size-4" /> <T>Add new category</T>
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border/70 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-start"><T>Category</T></th>
                  <th className="px-4 py-3 text-start"><T>Description</T></th>
                  <th className="px-4 py-3 text-start"><T>Slug</T></th>
                  <th className="px-4 py-3 text-start"><T>Products</T></th>
                  <th className="px-4 py-3 text-start"><T>Status</T></th>
                  <th className="px-4 py-3 text-start"><T>Order</T></th>
                  <th className="px-4 py-3 text-start"><T>Created</T></th>
                  <th className="px-4 py-3 text-end"><T>Actions</T></th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((category) => {
                  const item = localized(category);
                  const parent = allCategories.find((candidate) => candidate.id === category.parentId);
                  return (
                    <tr key={category.id} className="border-b border-border/50 last:border-0 hover:bg-secondary/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-56">
                          <img src={item.image} alt="" className="size-12 rounded-xl object-cover border border-border" />
                          <div className="min-w-0">
                            <p className="font-medium truncate">{item.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {parent ? localized(parent).name : <T>Top-level</T>}
                              {category.featured && <Star className="inline size-3 ms-1 text-primary fill-primary" />}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground max-w-52 truncate">{item.blurb || "—"}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{category.slug}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {category.productCount}
                        {category.childCount > 0 && (
                          <span className="block text-xs text-muted-foreground">
                            {category.childCount} <T>subcategories</T>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={category.active ? "success" : "neutral"}>
                          {category.active ? <T>Active</T> : <T>Inactive</T>}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 tabular-nums">{category.displayOrder}</td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {formatDateOnly(category.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => moveMutation.mutate({ id: category.id, direction: -1 })}
                            className="rounded-lg p-2 hover:bg-secondary"
                            aria-label={t("Move up")}
                            title={t("Move up")}
                          >
                            <ArrowUp className="size-4" />
                          </button>
                          <button
                            onClick={() => moveMutation.mutate({ id: category.id, direction: 1 })}
                            className="rounded-lg p-2 hover:bg-secondary"
                            aria-label={t("Move down")}
                            title={t("Move down")}
                          >
                            <ArrowDown className="size-4" />
                          </button>
                          <button
                            onClick={() => featuredMutation.mutate({ id: category.id, featured: !category.featured })}
                            className="rounded-lg p-2 hover:bg-secondary"
                            aria-label={t("Toggle featured")}
                            title={t("Toggle featured")}
                          >
                            <Star className={`size-4 ${category.featured ? "fill-primary text-primary" : ""}`} />
                          </button>
                          <button
                            onClick={() => statusMutation.mutate({ id: category.id, active: !category.active })}
                            className="rounded-lg p-2 hover:bg-secondary"
                            aria-label={t("Toggle active status")}
                            title={t("Toggle active status")}
                          >
                            {category.active ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                          </button>
                          <button
                            onClick={() => openEdit(category)}
                            className="rounded-lg p-2 hover:bg-secondary"
                            aria-label={t("Edit category")}
                            title={t("Edit category")}
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            onClick={() => openDelete(category)}
                            className="rounded-lg p-2 text-destructive hover:bg-destructive/10"
                            aria-label={t("Delete category")}
                            title={t("Delete category")}
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {data && data.pageCount > 1 && (
          <Pagination
            page={data.page}
            pageCount={data.pageCount}
            total={data.total}
            pageSize={data.pageSize}
            onPageChange={(page) => update({ page })}
          />
        )}
      </Panel>

      <CategoryEditor
        category={editing}
        categories={allCategories}
        open={editorOpen}
        onOpenChange={closeEditor}
      />

      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle><T>Delete category</T></AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  {deleting
                    ? t("Delete “{name}”?", { name: localized(deleting).name })
                    : ""}
                </p>
                {deleting?.productCount ? (
                  <p className="text-destructive">
                    {t(
                      "{count} products use this category. Choose where to move them; products are never deleted.",
                      { count: deleting.productCount },
                    )}
                  </p>
                ) : null}
                {deleting?.childCount ? (
                  <p className="text-destructive">
                    {t(
                      "{count} subcategories belong to this category. Choose a safe destination.",
                      { count: deleting.childCount },
                    )}
                  </p>
                ) : null}
                {Boolean(deleting?.productCount) && (
                  <label className="block text-sm">
                    <span className="block text-xs text-muted-foreground mb-1.5">
                      <T>Move products to</T>
                    </span>
                    <select
                      value={reassignProductsTo}
                      onChange={(event) => setReassignProductsTo(event.target.value)}
                      className="admin-input"
                    >
                      <option value=""><T>Choose a category…</T></option>
                      {reassignOptions.map((option) => (
                        <option key={option.id} value={option.id}>
                          {localized(option as AdminCategory).name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {Boolean(deleting?.childCount) && (
                  <label className="block text-sm">
                    <span className="block text-xs text-muted-foreground mb-1.5">
                      <T>Move subcategories to</T>
                    </span>
                    <select
                      value={reassignChildrenTo}
                      onChange={(event) => setReassignChildrenTo(event.target.value)}
                      className="admin-input"
                    >
                      <option value=""><T>Choose a parent…</T></option>
                      <option value="__top__"><T>Top level (no parent)</T></option>
                      {reassignOptions.map((option) => (
                        <option key={option.id} value={option.id}>
                          {localized(option as AdminCategory).name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel><T>Cancel</T></AlertDialogCancel>
            <AlertDialogAction
              disabled={!canDelete || deleteMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                deleteMutation.mutate();
              }}
            >
              <T>Delete category</T>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
