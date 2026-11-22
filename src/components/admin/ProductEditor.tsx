import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ImageIcon,
  Languages,
  Loader2,
  Save,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { T, useI18n } from "@/i18n/I18nProvider";
import { localizeCategory } from "@/i18n/localize";
import type { ProductTranslation } from "@/i18n/types";
import {
  type Category,
  type CategoryInfo,
  type Product,
  type ProductStatus,
  type ProductTag,
} from "@/lib/catalog-types";
import { categoryTreeOrder } from "@/lib/categories";
import { PRODUCT_IMAGE_MAX_BYTES } from "@/lib/product-image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  adminCreateProductFn,
  adminUpdateProductFn,
} from "@/functions/admin";
import { AdminField as Field, ToggleRow as Toggle } from "@/components/admin/ui";

const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const CONTENT_TABS = [
  { id: "en", label: "English content" },
  { id: "ar", label: "Arabic content" },
  { id: "fr", label: "French content" },
] as const;

type ContentTab = (typeof CONTENT_TABS)[number]["id"];

const TAG_LABELS: Record<ProductTag, string> = {
  bestseller: "Bestseller",
  new: "New",
};

type TranslationFormState = {
  name: string;
  short: string;
  description: string;
  ingredients: string;
  benefits: string;
  size: string;
};

type FormState = {
  name: string;
  slug: string;
  category: Category;
  price: string;
  compareAtPrice: string;
  image: string;
  short: string;
  description: string;
  ingredients: string;
  benefits: string;
  size: string;
  tags: ProductTag[];
  promoEligible: boolean;
  stock: string;
  lowStockThreshold: string;
  status: ProductStatus;
  visible: boolean;
  featured: boolean;
  ar: TranslationFormState;
  fr: TranslationFormState;
};

function translationFromProduct(translation?: ProductTranslation): TranslationFormState {
  return {
    name: translation?.name ?? "",
    short: translation?.short ?? "",
    description: translation?.description ?? "",
    ingredients: translation?.ingredients.join(", ") ?? "",
    benefits: translation?.benefits.join(", ") ?? "",
    size: translation?.size ?? "",
  };
}

function parseList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function fromProduct(product: Product | null, categories: CategoryInfo[]): FormState {
  if (!product) {
    return {
      name: "",
      slug: "",
      category: categories.find((category) => category.active)?.id ?? "natural-soaps",
      price: "",
      compareAtPrice: "",
      image: "",
      short: "",
      description: "",
      ingredients: "",
      benefits: "",
      size: "",
      tags: [],
      promoEligible: false,
      stock: "0",
      lowStockThreshold: "12",
      status: "active",
      visible: true,
      featured: false,
      ar: translationFromProduct(),
      fr: translationFromProduct(),
    };
  }
  return {
    name: product.name,
    slug: product.slug,
    category: product.category,
    price: String(product.price),
    compareAtPrice: product.compareAtPrice === null ? "" : String(product.compareAtPrice),
    image: product.image,
    short: product.short,
    description: product.description,
    ingredients: product.ingredients.join(", "),
    benefits: product.benefits.join(", "),
    size: product.size,
    tags: [...product.tags],
    promoEligible: product.promoEligible,
    stock: String(product.stock),
    lowStockThreshold: String(product.lowStockThreshold),
    status: product.status,
    visible: product.visible,
    featured: product.featured,
    ar: translationFromProduct(product.i18n?.ar),
    fr: translationFromProduct(product.i18n?.fr),
  };
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function ProductEditor({
  product,
  categories,
  open,
  onOpenChange,
}: {
  product: Product | null;
  categories: CategoryInfo[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(() => fromProduct(product, categories));
  const [error, setError] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [contentTab, setContentTab] = useState<ContentTab>("en");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(fromProduct(product, categories));
    setSlugTouched(Boolean(product));
    setError(null);
    setContentTab("en");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [product, categories, open]);

  const save = useMutation({
    mutationFn: async () => {
      const compare = form.compareAtPrice.trim();
      const ingredients = parseList(form.ingredients);
      const benefits = parseList(form.benefits);
      // Blank translated fields fall back to the English base so no empty
      // translation is stored. Only ar/fr are sent; the server keeps every
      // other locale that may already exist on the product.
      const buildTranslation = (draft: TranslationFormState): ProductTranslation => {
        const translatedIngredients = parseList(draft.ingredients);
        const translatedBenefits = parseList(draft.benefits);
        return {
          name: draft.name.trim() || form.name,
          short: draft.short.trim() || form.short,
          description: draft.description.trim() || form.description,
          ingredients: translatedIngredients.length ? translatedIngredients : ingredients,
          benefits: translatedBenefits.length ? translatedBenefits : benefits,
          size: draft.size.trim() || form.size,
        };
      };
      const input = {
        name: form.name,
        slug: form.slug,
        category: form.category,
        price: Number(form.price),
        compareAtPrice: compare === "" ? null : Number(compare),
        image: form.image,
        short: form.short,
        description: form.description,
        ingredients,
        benefits,
        size: form.size,
        tags: form.tags,
        promoEligible: form.promoEligible,
        stock: Number(form.stock),
        lowStockThreshold: Number(form.lowStockThreshold),
        status: form.status,
        visible: form.visible,
        featured: form.featured,
        i18n: {
          ar: buildTranslation(form.ar),
          fr: buildTranslation(form.fr),
        },
      };
      return product
        ? adminUpdateProductFn({ data: { id: product.id, input } })
        : adminCreateProductFn({ data: input });
    },
    onSuccess: async (result) => {
      if (!result.ok) {
        setError(t(result.error));
        return;
      }
      toast.success(product ? t("Product updated") : t("Product created"));
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await queryClient.invalidateQueries({ queryKey: ["storefront"] });
      onOpenChange(false);
    },
    onError: () => setError(t("We couldn't save the product. Please try again.")),
  });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const setTranslation = (
    target: "ar" | "fr",
    field: keyof TranslationFormState,
    value: string,
  ) =>
    setForm((current) => ({
      ...current,
      [target]: { ...current[target], [field]: value },
    }));

  const toggleTag = (tag: ProductTag) =>
    setForm((current) => ({
      ...current,
      tags: current.tags.includes(tag)
        ? current.tags.filter((item) => item !== tag)
        : [...current.tags, tag],
    }));

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Allow selecting the same file again after a validation failure.
    event.target.value = "";
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      setError(t("Only JPG, JPEG, PNG or WEBP images are accepted."));
      return;
    }
    if (file.size > PRODUCT_IMAGE_MAX_BYTES) {
      setError(t("The image must be 5 MB or smaller."));
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") set("image", reader.result);
    };
    reader.onerror = () => setError(t("Upload a product image."));
    // FileReader produces a stable data URL — never a temporary blob: URL.
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    set("image", "");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {product ? <T>Edit product</T> : <T>New product</T>}
          </DialogTitle>
          <DialogDescription>
            <T>Changes here flow straight to the storefront, including pricing and stock.</T>
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!form.image.trim()) {
              setError(t("Upload a product image."));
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

          {contentTab === "en" ? (
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label={t("Name")} required className="sm:col-span-2">
                <input
                  required
                  value={form.name}
                  onChange={(event) => {
                    const name = event.target.value;
                    setForm((current) => ({
                      ...current,
                      name,
                      ...(slugTouched ? {} : { slug: slugify(name) }),
                    }));
                  }}
                  className="admin-input"
                  placeholder={t("Rose & Olive Soap")}
                />
              </Field>
              <Field label={t("Slug")} required>
                <input
                  required
                  value={form.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    set("slug", slugify(event.target.value));
                  }}
                  className="admin-input"
                  placeholder={t("rose-olive-soap")}
                />
              </Field>
              <Field label={t("Category")} required>
                <select
                  value={form.category}
                  onChange={(event) => set("category", event.target.value as Category)}
                  className="admin-input"
                >
                  {categoryTreeOrder(categories).map((category) => {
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
              </Field>
              <Field label={t("Price (TND)")} required>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.001"
                  value={form.price}
                  onChange={(event) => set("price", event.target.value)}
                  className="admin-input"
                  placeholder={t("12.000")}
                />
              </Field>
              <Field label={t("Compare-at price (TND)")}>
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  value={form.compareAtPrice}
                  onChange={(event) => set("compareAtPrice", event.target.value)}
                  className="admin-input"
                  placeholder={t("Optional — higher than price")}
                />
              </Field>

              <div className="sm:col-span-2">
                <p className="block text-xs text-muted-foreground mb-1.5">
                  {t("Product image")} <span className="text-destructive">*</span>
                </p>
                <div className="space-y-2">
                  {form.image ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <img
                        src={form.image}
                        alt={t("Product image")}
                        className="size-20 rounded-xl object-cover bg-cream border border-border"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-2 rounded-xl border border-border h-9 px-3 text-sm hover:bg-secondary"
                        >
                          <ImageIcon className="size-4" /> <T>Replace image</T>
                        </button>
                        <button
                          type="button"
                          onClick={removeImage}
                          className="inline-flex items-center gap-2 rounded-xl border border-border h-9 px-3 text-sm text-destructive hover:bg-destructive/10"
                        >
                          <X className="size-4" /> <T>Remove image</T>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-xl border border-dashed border-border h-10 px-4 text-sm hover:bg-secondary"
                    >
                      <Upload className="size-4" /> <T>Upload image</T>
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleImageChange}
                    aria-label={t("Product image")}
                  />
                  <p className="text-xs text-muted-foreground">
                    <T>JPG, JPEG, PNG or WEBP · up to 5 MB</T>
                  </p>
                </div>
              </div>

              <Field label={t("Short description")} className="sm:col-span-2">
                <input
                  value={form.short}
                  onChange={(event) => set("short", event.target.value)}
                  className="admin-input"
                  placeholder={t("A gentle everyday bar with...")}
                />
              </Field>
              <Field label={t("Description")} className="sm:col-span-2">
                <textarea
                  value={form.description}
                  onChange={(event) => set("description", event.target.value)}
                  rows={3}
                  className="admin-input h-auto py-2"
                  placeholder={t("Tell the story of this product…")}
                />
              </Field>
              <Field label={t("Ingredients (comma separated)")}>
                <input
                  value={form.ingredients}
                  onChange={(event) => set("ingredients", event.target.value)}
                  className="admin-input"
                  placeholder={t("Olive oil, Damask rose, Shea butter")}
                />
              </Field>
              <Field label={t("Benefits (comma separated)")}>
                <input
                  value={form.benefits}
                  onChange={(event) => set("benefits", event.target.value)}
                  className="admin-input"
                  placeholder={t("Moisturises, Soothes, Glows")}
                />
              </Field>
              <Field label={t("Size")}>
                <input
                  value={form.size}
                  onChange={(event) => set("size", event.target.value)}
                  className="admin-input"
                  placeholder={t("110 g")}
                />
              </Field>
              <Field label={t("Status")}>
                <select
                  value={form.status}
                  onChange={(event) => set("status", event.target.value as ProductStatus)}
                  className="admin-input"
                >
                  <option value="active"><T>Active</T></option>
                  <option value="draft"><T>Draft</T></option>
                  <option value="archived"><T>Archived</T></option>
                </select>
              </Field>
              <Field label={t("Stock")} required>
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(event) => set("stock", event.target.value)}
                  className="admin-input"
                />
              </Field>
              <Field label={t("Low-stock threshold")}>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.lowStockThreshold}
                  onChange={(event) => set("lowStockThreshold", event.target.value)}
                  className="admin-input"
                />
              </Field>
            </div>
          ) : (
            <div className="rounded-xl border border-border p-4 space-y-3">
              <p className="text-sm font-medium flex items-center gap-2">
                <Languages className="size-4 text-primary" /> <T>Translation</T>
                <span className="text-xs font-normal text-muted-foreground">
                  {contentTab === "ar" ? t("Arabic content") : t("French content")}
                </span>
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label={t("Name")} className="sm:col-span-2">
                  <input
                    value={form[contentTab].name}
                    onChange={(event) => setTranslation(contentTab, "name", event.target.value)}
                    className="admin-input"
                    placeholder={t("Rose & Olive Soap")}
                    dir={contentTab === "ar" ? "rtl" : undefined}
                  />
                </Field>
                <Field label={t("Short description")} className="sm:col-span-2">
                  <input
                    value={form[contentTab].short}
                    onChange={(event) => setTranslation(contentTab, "short", event.target.value)}
                    className="admin-input"
                    placeholder={t("A gentle everyday bar with...")}
                    dir={contentTab === "ar" ? "rtl" : undefined}
                  />
                </Field>
                <Field label={t("Description")} className="sm:col-span-2">
                  <textarea
                    value={form[contentTab].description}
                    onChange={(event) => setTranslation(contentTab, "description", event.target.value)}
                    rows={3}
                    className="admin-input h-auto py-2"
                    placeholder={t("Tell the story of this product…")}
                    dir={contentTab === "ar" ? "rtl" : undefined}
                  />
                </Field>
                <Field label={t("Ingredients (comma separated)")}>
                  <input
                    value={form[contentTab].ingredients}
                    onChange={(event) => setTranslation(contentTab, "ingredients", event.target.value)}
                    className="admin-input"
                    placeholder={t("Olive oil, Damask rose, Shea butter")}
                    dir={contentTab === "ar" ? "rtl" : undefined}
                  />
                </Field>
                <Field label={t("Benefits (comma separated)")}>
                  <input
                    value={form[contentTab].benefits}
                    onChange={(event) => setTranslation(contentTab, "benefits", event.target.value)}
                    className="admin-input"
                    placeholder={t("Moisturises, Soothes, Glows")}
                    dir={contentTab === "ar" ? "rtl" : undefined}
                  />
                </Field>
                <Field label={t("Size")}>
                  <input
                    value={form[contentTab].size}
                    onChange={(event) => setTranslation(contentTab, "size", event.target.value)}
                    className="admin-input"
                    placeholder={t("110 g")}
                    dir={contentTab === "ar" ? "rtl" : undefined}
                  />
                </Field>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-border p-4 space-y-3">
            <p className="text-sm font-medium flex items-center gap-2">
              <Sparkles className="size-4 text-primary" /> <T>Merchandising & promo</T>
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <Toggle
                label={t("Visible in shop")}
                description={t("Hidden products stay in the admin catalogue")}
                checked={form.visible}
                onChange={(value) => set("visible", value)}
              />
              <Toggle
                label={t("Featured")}
                description={t("Prioritised in the shop's default sort")}
                checked={form.featured}
                onChange={(value) => set("featured", value)}
              />
              <Toggle
                label={t("Eligible for add-on discount")}
                description={t("Gets the promo rate when the add-on is in the cart")}
                checked={form.promoEligible}
                onChange={(value) => set("promoEligible", value)}
              />
              <div className="flex flex-wrap items-center gap-3">
                {(["bestseller", "new"] as ProductTag[]).map((tag) => (
                  <label key={tag} className="inline-flex items-center gap-1.5 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.tags.includes(tag)}
                      onChange={() => toggleTag(tag)}
                      className="accent-primary size-4"
                    />
                    <span className="capitalize">{t(TAG_LABELS[tag])}</span>
                  </label>
                ))}
              </div>
            </div>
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
              disabled={save.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground h-10 px-5 text-sm hover:bg-primary/90 disabled:opacity-60"
            >
              {save.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {save.isPending ? <T>Saving…</T> : product ? <T>Save changes</T> : <T>Create product</T>}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

