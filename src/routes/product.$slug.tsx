import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Heart, Leaf, Star, Truck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { formatTND } from "@/lib/products";
import { useCart } from "@/lib/cart";
import { useCatalog } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";
import { getProductPage, submitReviewFn } from "@/functions/storefront";
import { T, useI18n } from "@/i18n/I18nProvider";
import { translate } from "@/i18n/translate";
import { localizeCategory, localizeProduct } from "@/i18n/localize";
import { categoryPath } from "@/lib/categories";
import { canonicalHead, noIndex, productPath, seo, seoExact, socialMeta, webUrl } from "@/lib/seo";
import type { Locale } from "@/i18n/types";

export const Route = createFileRoute("/product/$slug")({
  loader: async ({ params }) => {
    const detail = await getProductPage({ data: { slug: params.slug } });
    if (!detail) throw notFound();
    return detail;
  },
  head: ({ loaderData, matches }) => {
    const root = matches[0]?.loaderData as { locale?: Locale; origin?: string } | undefined;
    const locale = root?.locale ?? "en";
    if (!loaderData) {
      const page = seoExact(
        translate(locale, "Product | VELOURA"),
        translate(locale, "Natural Tunisian skincare"),
      );
      return { meta: [...page.meta, noIndex] };
    }

    const product = localizeProduct(loaderData.product, locale);
    const description = product.short || product.description;
    const page = seo(product.name, description, "product");
    const origin = root?.origin;
    const url = product.visible && origin ? new URL(productPath(product.slug), origin).href : undefined;
    const canonical = url ? canonicalHead(url) : undefined;
    const image = webUrl(product.image, origin);
    const structuredData = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description,
      image,
      brand: { "@type": "Brand", name: "VELOURA" },
      offers: {
        "@type": "Offer",
        url,
        price: product.price,
        priceCurrency: "TND",
        availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      },
    };
    return {
      links: canonical?.links,
      scripts: url
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify(structuredData).replaceAll("<", "\\u003c"),
            },
          ]
        : undefined,
      meta: [
        ...page.meta,
        ...socialMeta(image),
        ...(canonical?.meta ?? []),
        ...(!product.visible ? [noIndex] : []),
      ],
    };
  },
  component: ProductPage,
});

function ProductPage() {
  const { product: p, reviews } = Route.useLoaderData();
  const { add, toggleWish, wishlist } = useCart();
  const { visibleProducts, categories } = useCatalog();
  const { t, locale } = useI18n();
  const localized = localizeProduct(p, locale);
  const breadcrumbCategories = categoryPath(categories, p.category);
  const [qty, setQty] = useState(1);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const liked = wishlist.includes(p.slug);
  const soldOut = p.stock <= 0;
  const lowStock = !soldOut && p.stock <= p.lowStockThreshold;

  const submitReview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSubmitting(true);
    try {
      const result = await submitReviewFn({
        data: {
          productSlug: p.slug,
          author: String(data.get("author") ?? ""),
          city: String(data.get("city") ?? ""),
          rating: Number(data.get("rating") ?? 5),
          text: String(data.get("text") ?? ""),
        },
      });
      if (!result.ok) {
        toast.error(t(result.error));
        return;
      }
      toast.success(t("Thank you! Your review is waiting for approval."));
      form.reset();
      setShowReviewForm(false);
    } catch {
      toast.error(t("We couldn't send your review. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-v py-12">
      <nav className="text-sm text-muted-foreground mb-6">
        <Link to="/shop" className="hover:text-primary">
          <T>Shop</T>
        </Link>
        {breadcrumbCategories.map((category) => (
          <span key={category.id}>
            {" / "}
            <Link
              to="/shop"
              search={{ category: category.slug }}
              className="hover:text-primary"
            >
              {localizeCategory(category, locale).name}
            </Link>
          </span>
        ))}
        {" / "}
        {localized.name}
      </nav>
      <div className="grid md:grid-cols-2 gap-12">
        <div>
          <img
            src={p.image}
            alt={localized.name}
            width={1024}
            height={1024}
            className="rounded-[2.5rem] shadow-soft aspect-square object-cover w-full"
          />
          {p.compareAtPrice !== null && (
            <p className="mt-4 text-center rounded-full bg-secondary py-2 text-primary">
              {t("Save {amount} — was {price}", {
                amount: formatTND(p.compareAtPrice - p.price),
                price: formatTND(p.compareAtPrice),
              })}
            </p>
          )}
        </div>
        <div className="animate-rise">
          <p className="eyebrow">{localized.size}</p>
          <h1 className="text-5xl md:text-6xl mt-2">{localized.name}</h1>
          <p className="flex items-center gap-1 mt-3 text-muted-foreground">
            <Star className="size-4 fill-accent text-accent" /> {p.rating.toFixed(1)} ({p.reviews}{" "}
            {t("reviews")})
          </p>
          <p className="text-3xl text-primary mt-5">{formatTND(p.price)}</p>
          {p.promoEligible && (
            <p className="mt-2 inline-block rounded-full bg-secondary px-4 py-1 text-sm">
              <T>Eligible for the add-on discount</T>
            </p>
          )}
          <p className="mt-6 text-lg text-muted-foreground">{localized.description}</p>

          <p className={`mt-4 text-sm ${lowStock ? "text-destructive" : "text-muted-foreground"}`}>
            {soldOut
              ? t("Currently sold out")
              : lowStock
                ? t("Only {count} left in stock", { count: p.stock })
                : t("In stock")}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full border border-border">
              <button
                className="px-4 py-3"
                onClick={() => setQty(Math.max(1, qty - 1))}
                aria-label={t("Decrease quantity")}
              >
                −
              </button>
              <span className="w-8 text-center">{qty}</span>
              <button
                className="px-4 py-3"
                onClick={() => setQty(Math.min(p.stock || 1, qty + 1))}
                aria-label={t("Increase quantity")}
              >
                +
              </button>
            </div>
            <button
              className="btn-primary disabled:opacity-50"
              disabled={soldOut}
              onClick={() => {
                const added = add(p.slug, qty);
                if (added) toast.success(t("Added to your cart"));
                else toast.error(t("This product is currently sold out"));
              }}
            >
              {soldOut ? t("Sold out") : t("Add to cart")}
            </button>
            <button onClick={() => toggleWish(p.slug)} className="btn-outline" aria-label={t("Wishlist")}>
              <Heart className={`size-5 ${liked ? "fill-primary" : ""}`} />
            </button>
          </div>
          <p className="mt-6 flex items-center gap-2 text-primary">
            <Truck className="size-5" /> <T>Free delivery across Tunisia</T>
          </p>
          <div className="mt-8 grid sm:grid-cols-2 gap-4">
            <div className="rounded-3xl bg-cream p-6">
              <h3 className="text-xl"><T>Ingredients</T></h3>
              <ul className="mt-2 text-muted-foreground">
                {localized.ingredients.map((ingredient) => (
                  <li key={ingredient} className="flex gap-2 items-center">
                    <Leaf className="size-4 text-accent" />
                    {t(ingredient)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl bg-secondary p-6">
              <h3 className="text-xl"><T>Benefits</T></h3>
              <ul className="mt-2 text-muted-foreground">
                {localized.benefits.map((benefit) => (
                  <li key={benefit}>✿ {t(benefit)}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      <section className="mt-20">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="eyebrow"><T>Community</T></p>
            <h2 className="text-4xl mt-1"><T>Reviews</T></h2>
          </div>
          <button className="btn-outline" onClick={() => setShowReviewForm((value) => !value)}>
            {showReviewForm ? t("Close") : t("Write a review")}
          </button>
        </div>

        {showReviewForm && (
          <form
            onSubmit={submitReview}
            className="rounded-3xl bg-card border border-border p-6 grid sm:grid-cols-2 gap-4 mb-8 animate-rise"
          >
            <input required name="author" placeholder={t("Your name")} className="field" />
            <input name="city" placeholder={t("City")} className="field" />
            <label className="field flex items-center gap-2">
              <span className="text-muted-foreground text-sm"><T>Rating</T></span>
              <select name="rating" defaultValue="5" className="bg-transparent outline-none flex-1">
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>
                    {"★".repeat(value)}
                  </option>
                ))}
              </select>
            </label>
            <textarea
              required
              name="text"
              rows={4}
              placeholder={t("What did you love about it?")}
              className="field sm:col-span-2"
            />
            <button className="btn-primary sm:col-span-2 justify-self-start" disabled={submitting}>
              {submitting ? t("Sending…") : t("Submit review")}
            </button>
            <p className="text-sm text-muted-foreground sm:col-span-2">
              <T>Reviews are published after a quick moderation check.</T>
            </p>
          </form>
        )}

        {reviews.length ? (
          <div className="grid md:grid-cols-2 gap-4">
            {reviews.map((review) => (
              <figure key={review.id} className="rounded-3xl bg-card border border-border p-6">
                <p className="text-accent">{"★".repeat(review.rating)}</p>
                <blockquote className="mt-3 text-lg text-muted-foreground">“{t(review.text)}”</blockquote>
                <figcaption className="mt-3 text-sm">
                  {review.author}
                  {review.city ? ` · ${review.city}` : ""}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">
            <T>No published reviews yet — be the first to share your ritual.</T>
          </p>
        )}
      </section>

      <h2 className="text-4xl mt-20 mb-8 text-center"><T>You may also love</T></h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {visibleProducts
          .filter((candidate) => candidate.slug !== p.slug)
          .slice(0, 3)
          .map((candidate) => (
            <ProductCard key={candidate.slug} p={candidate} />
          ))}
      </div>
    </div>
  );
}
