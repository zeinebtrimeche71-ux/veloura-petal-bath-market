import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImageIcon, Languages, Loader2, Save, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { T, useI18n } from "@/i18n/I18nProvider";
import { localizeCategory } from "@/i18n/localize";
import type { CategoryTranslation } from "@/i18n/types";
import { type Category, type CategoryInfo } from "@/lib/catalog-types";
import { categoryBranchIds, categoryTreeOrder, slugifyCategory } from "@/lib/categories";
import { CATEGORY_IMAGE_MAX_BYTES } from "@/lib/product-image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AdminField, ToggleRow } from "@/components/admin/ui";
import {
  adminCreateCategoryFn,
  adminUpdateCategoryFn,
} from "@/functions/admin";
import type { CategoryInput } from "@/server/category-service";

const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const CONTENT_TABS = [
  { id: "en", label: "English content" },
  { id: "ar", label: "Arabic content" },
  { id: "fr", label: "French content" },
] as const;

type ContentTab = (typeof CONTENT_TABS)[number]["id"];

type FormState = {
  name: string;
  slug: string;
  blurb: string;
  image: string;
  parentId: string;
  active: boolean;
  featured: boolean;
  displayOrder: string;
  seoTitle: string;
  seoDescription: string;
  ar: CategoryTranslation;
  fr: CategoryTranslation;
};

function draftTranslation(translation?: CategoryTranslation): CategoryTranslation {
  return { name: translation?.name ?? "", blurb: translation?.blurb ?? "" };
}

function fromCategory(category: CategoryInfo | null): FormState {
  if (!category) {
    return {
      name: "",
      slug: "",
      blurb: "",
      image: "",
      parentId: "",
      active: true,
      featured: false,
      displayOrder: "0",
      seoTitle: "",
      seoDescription: "",
      ar: draftTranslation(),
      fr: draftTranslation(),
    };
  }
  return {
    name: category.name,
    slug: category.slug,
    blurb: category.blurb,
    image: category.image,
    parentId: category.parentId ?? "",
    active: category.active,
    featured: category.featured,
    displayOrder: String(category.displayOrder),
    seoTitle: category.seoTitle,
    seoDescription: category.seoDescription,
    ar: draftTranslation(category.i18n?.ar),
    fr: draftTranslation(category.i18n?.fr),
  };
}

export function CategoryEditor({
  category,
  categories,
  open,
  onOpenChange,
}: {
  category: CategoryInfo | null;
  categories: CategoryInfo[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(() => fromCategory(category));
  const [error, setError] = useState<string | null>(null);
  const [contentTab, setContentTab] = useState<ContentTab>("en");
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(fromCategory(category));
    setSlugTouched(Boolean(category));
    setError(null);
    setContentTab("en");
    setUploading(false);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [category, open]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const setTranslation = (
    key: "ar" | "fr",
    field: keyof CategoryTranslation,
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      [key]: { ...current[key], [field]: value },
    }));
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Allow selecting the same file again after a validation failure.
    event.target.value = "";
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      setError(t("Only JPG, JPEG, PNG or WEBP images are accepted."));
      return;
    }
    if (file.size > CATEGORY_IMAGE_MAX_BYTES) {
      setError(t("The image must be 5 MB or smaller."));
      return;
    }
    setError(null);
    setUploading(true);
    setUploadProgress(0);
    const reader = new FileReader();
    reader.onprogress = (progress) => {
      if (progress.lengthComputable) {
        setUploadProgress(Math.round((progress.loaded / progress.total) * 100));
      }
    };
    reader.onload = () => {
      if (typeof reader.result === "string") set("image", reader.result);
      setUploadProgress(100);
      setUploading(false);
    };
    reader.onerror = () => {
      setUploading(false);
      setError(t("Upload a category image."));
    };
    // FileReader produces a stable data URL — never a temporary blob: URL.
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    set("image", "");
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const branch = category ? categoryBranchIds(categories, category.id) : new Set<Category>();
  const parentOptions = categoryTreeOrder(categories.filter((item) => !branch.has(item.id)));

  const buildInput = (): CategoryInput => ({
    name: form.name.trim(),
    slug: form.slug.trim(),
    blurb: form.blurb.trim(),
    image: form.image.trim(),
    parentId: form.parentId ? (form.parentId as Category) : null,
    active: form.active,
    featured: form.featured,
    displayOrder: Number(form.displayOrder) || 0,
    seoTitle: form.seoTitle.trim(),
    seoDescription: form.seoDescription.trim(),
    i18n: {
      en: { name: form.name.trim(), blurb: form.blurb.trim() },
      ar: {
        name: form.ar.name.trim() || form.name.trim(),
        blurb: form.ar.blurb.trim() || form.blurb.trim(),
      },
      fr: {
        name: form.fr.name.trim() || form.name.trim(),
        blurb: form.fr.blurb.trim() || form.blurb.trim(),
      },
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const input = buildInput();
      return category
        ? adminUpdateCategoryFn({ data: { id: category.id, input } })
        : adminCreateCategoryFn({ data: input });
    },
    onSuccess: async (result) => {
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success(category ? t("Category updated") : t("Category created"));
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await queryClient.invalidateQueries({ queryKey: ["storefront"] });
      onOpenChange(false);
    },
    onError: (mutationError) => {
      setError(mutationError instanceof Error ? mutationError.message : t("Something went wrong. Please try again."));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {category ? <T>Edit category</T> : <T>Add new category</T>}
          </DialogTitle>
          <DialogDescription>
            <T>Category changes appear across the shop, navigation and product pages.</T>
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!form.image.trim()) {
              setError(t("Upload a category image."));
              return;
            }
            setError(null);
            save.mutate();
          }}
        >
          <div className="flex flex-wrap gap-1 border-b border-border">
            {CONTENT_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setContentTab(tab.id)}
                className={`rounded-t-lg px-3 py-2 text-sm transition-colors ${
                  contentTab === tab.id
                    ? "border-b-2 border-primary font-medium text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t(tab.label)}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-4" dir={contentTab === "ar" ? "rtl" : "ltr"}>
            {contentTab === "en" ? (
              <>
                <AdminField label={t("Name (English)")} required className="sm:col-span-2">
                  <input
                    required
                    value={form.name}
                    onChange={(event) => {
                      const value = event.target.value;
                      set("name", value);
                      if (!slugTouched) set("slug", slugifyCategory(value));
                    }}
                    className="admin-input"
                    placeholder={t("Natural Soaps")}
                  />
                </AdminField>
                <AdminField label={t("Description (English)")} className="sm:col-span-2">
                  <textarea
                    rows={3}
                    value={form.blurb}
                    onChange={(event) => set("blurb", event.target.value)}
                    className="admin-input"
                    placeholder={t("Cold-processed, handmade bars")}
                  />
                </AdminField>
              </>
            ) : contentTab === "ar" ? (
              <>
                <AdminField label={t("Name (Arabic)")} className="sm:col-span-2">
                  <input
                    dir="rtl"
                    value={form.ar.name}
                    onChange={(event) => setTranslation("ar", "name", event.target.value)}
                    className="admin-input"
                    placeholder={t("الصابون الطبيعي")}
                  />
                </AdminField>
                <AdminField label={t("Description (Arabic)")} className="sm:col-span-2">
                  <textarea
                    dir="rtl"
                    rows={3}
                    value={form.ar.blurb}
                    onChange={(event) => setTranslation("ar", "blurb", event.target.value)}
                    className="admin-input"
                    placeholder={t("قطع صابون مصنوعة يدوياً بطريقة التبريد")}
                  />
                </AdminField>
              </>
            ) : (
              <>
                <AdminField label={t("Name (French)")} className="sm:col-span-2">
                  <input
                    value={form.fr.name}
                    onChange={(event) => setTranslation("fr", "name", event.target.value)}
                    className="admin-input"
                    placeholder={t("Savons naturels")}
                  />
                </AdminField>
                <AdminField label={t("Description (French)")} className="sm:col-span-2">
                  <textarea
                    rows={3}
                    value={form.fr.blurb}
                    onChange={(event) => setTranslation("fr", "blurb", event.target.value)}
                    className="admin-input"
                    placeholder={t("Savons façonnés à froid")}
                  />
                </AdminField>
              </>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4 rounded-2xl border border-border p-4">
            <h3 className="sm:col-span-2 flex items-center gap-2 text-sm font-medium">
              <Languages className="size-4 text-primary" /> <T>Category settings</T>
            </h3>
            <AdminField label={t("Slug")} required>
              <input
                required
                value={form.slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  set("slug", slugifyCategory(event.target.value));
                }}
                className="admin-input"
                placeholder={t("natural-soaps")}
              />
            </AdminField>
            <AdminField label={t("Parent category")}>
              <select
                value={form.parentId}
                onChange={(event) => set("parentId", event.target.value)}
                className="admin-input"
              >
                <option value="">{t("No parent (top-level category)")}</option>
                {parentOptions.map((option) => {
                  const localized = localizeCategory(option, locale);
                  return (
                    <option key={option.id} value={option.id}>
                      {option.parentId ? "↳ " : ""}
                      {localized.name}
                    </option>
                  );
                })}
              </select>
            </AdminField>
            <AdminField label={t("Display order")}>
              <input
                type="number"
                min="0"
                value={form.displayOrder}
                onChange={(event) => set("displayOrder", event.target.value)}
                className="admin-input"
              />
            </AdminField>
            <AdminField label={t("SEO title")}>
              <input
                value={form.seoTitle}
                onChange={(event) => set("seoTitle", event.target.value)}
                className="admin-input"
                placeholder={t("Natural Soaps | VELOURA")}
              />
            </AdminField>
            <AdminField label={t("SEO description")} className="sm:col-span-2">
              <textarea
                rows={2}
                value={form.seoDescription}
                onChange={(event) => set("seoDescription", event.target.value)}
                className="admin-input"
              />
            </AdminField>
            <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
              <ToggleRow
                label={t("Active")}
                description={t("Show this category on the storefront.")}
                checked={form.active}
                onChange={(value) => set("active", value)}
              />
              <ToggleRow
                label={t("Featured")}
                description={t("Give this category priority in category lists.")}
                checked={form.featured}
                onChange={(value) => set("featured", value)}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-border p-4">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-medium">
              <ImageIcon className="size-4 text-primary" /> <T>Category image</T>
            </h3>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              className="hidden"
              aria-label={t("Upload category image")}
            />
            {form.image ? (
              <div className="flex flex-wrap items-center gap-4">
                <img
                  src={form.image}
                  alt={t("Category image preview")}
                  className="size-24 rounded-2xl object-cover border border-border"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl border border-border h-9 px-3 text-sm hover:bg-secondary"
                  >
                    <Upload className="size-4" /> <T>Replace image</T>
                  </button>
                  <button
                    type="button"
                    onClick={removeImage}
                    className="inline-flex items-center gap-2 rounded-xl border border-border h-9 px-3 text-sm hover:bg-secondary"
                  >
                    <X className="size-4" /> <T>Remove image</T>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground h-10 px-5 text-sm hover:bg-primary/90"
              >
                <Upload className="size-4" /> <T>Upload category image</T>
              </button>
            )}
            {uploading && (
              <div className="mt-3" aria-live="polite">
                <p className="mb-1 text-xs text-muted-foreground">
                  <T>Uploading image…</T> {uploadProgress}%
                </p>
                <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              <T>JPG, JPEG, PNG or WEBP · up to 5 MB. The image is saved with the catalogue record.</T>
            </p>
          </div>

          {error && (
            <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
          )}

          <DialogFooter>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-xl border border-border h-10 px-4 text-sm hover:bg-secondary"
            >
              <T>Cancel</T>
            </button>
            <button
              disabled={save.isPending || uploading}
              className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground h-10 px-5 text-sm hover:bg-primary/90 disabled:opacity-60"
            >
              {save.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {save.isPending ? <T>Saving…</T> : category ? <T>Save changes</T> : <T>Create category</T>}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
