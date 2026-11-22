import { Link } from "@tanstack/react-router";
import { Heart, Star } from "lucide-react";
import { toast } from "sonner";
import { formatTND, type Product } from "@/lib/products";
import { useCart } from "@/lib/cart";
import { T, useI18n } from "@/i18n/I18nProvider";
import { localizeProduct } from "@/i18n/localize";

export function ProductCard({ p }: { p: Product }) {
  const { add, toggleWish, wishlist } = useCart();
  const { t, locale } = useI18n();
  const product = localizeProduct(p, locale);
  const liked = wishlist.includes(p.slug);
  const soldOut = p.stock <= 0;

  return (
    <div className="group rounded-3xl bg-card border border-border overflow-hidden transition-all hover:shadow-soft hover:-translate-y-1 flex flex-col">
      <div className="relative aspect-square overflow-hidden bg-cream">
        <Link to="/product/$slug" params={{ slug: p.slug }}>
          <img
            src={product.image}
            alt={product.name}
            width={1024}
            height={1024}
            loading="lazy"
            className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        </Link>
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          {p.tags.includes("new") && (
            <span className="rounded-full bg-card/90 px-3 py-1 text-xs tracking-wider uppercase"><T>New</T></span>
          )}
          {p.tags.includes("bestseller") && (
            <span className="rounded-full bg-primary text-primary-foreground px-3 py-1 text-xs tracking-wider uppercase">
              <T>Bestseller</T>
            </span>
          )}
          {soldOut && (
            <span className="rounded-full bg-foreground/80 text-background px-3 py-1 text-xs tracking-wider uppercase">
              <T>Sold out</T>
            </span>
          )}
        </div>
        <button
          onClick={() => toggleWish(p.slug)}
          aria-label={liked ? t("Remove from wishlist") : t("Add to wishlist")}
          className="absolute top-3 right-3 size-10 grid place-items-center rounded-full bg-card/90"
        >
          <Heart className={`size-5 ${liked ? "fill-primary text-primary" : ""}`} />
        </button>
      </div>
      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Star className="size-4 fill-accent text-accent" /> {p.rating.toFixed(1)} · {p.reviews} {t("reviews")}
        </div>
        <Link to="/product/$slug" params={{ slug: p.slug }}>
          <h3 className="text-2xl mt-1 hover:text-primary">{product.name}</h3>
        </Link>
        <p className="text-muted-foreground text-[0.95rem]">{product.short}</p>
        <div className="mt-4 flex items-center justify-between gap-3 pt-2 mt-auto">
          <span className="flex flex-col">
            <span className="text-lg font-medium text-primary">{formatTND(product.price)}</span>
            {product.compareAtPrice !== null && (
              <span className="text-xs text-muted-foreground line-through">
                {formatTND(product.compareAtPrice)}
              </span>
            )}
          </span>
          <button
            onClick={() => {
              const added = add(p.slug);
              if (added) toast.success(t("{name} added to your cart", { name: product.name }));
              else toast.error(t("This product is currently sold out"));
            }}
            disabled={soldOut}
            className="rounded-full bg-secondary text-secondary-foreground px-4 py-2 text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50 disabled:pointer-events-none"
          >
            {soldOut ? t("Sold out") : t("Add to cart")}
          </button>
        </div>
      </div>
    </div>
  );
}
