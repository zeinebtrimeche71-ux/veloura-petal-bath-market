import { createFileRoute, Link } from "@tanstack/react-router";
import { Leaf, Sparkles, Truck, HandHeart, Instagram } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { heroImage, formatTND } from "@/lib/products";
import { useCatalog } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";
import { SectionTitle } from "@/components/PageHero";
import { reviews } from "@/lib/content";
import { seo, socialMeta, webUrl } from "@/lib/seo";
import { subscribeFn } from "@/functions/storefront";
import { T, useI18n } from "@/i18n/I18nProvider";
import { translate } from "@/i18n/translate";
import { localizeCategory, localizeProduct } from "@/i18n/localize";
import { topLevelCategories } from "@/lib/categories";
import type { Locale } from "@/i18n/types";

export const Route = createFileRoute("/")({
  head: ({ matches }) => {
    const root = matches[0]?.loaderData as { locale?: Locale; origin?: string } | undefined;
    const locale = root?.locale ?? "en";
    const page = seo(
      translate(locale, "Natural Tunisian skincare"),
      translate(
        locale,
        "VELOURA — handmade natural soaps, bath salts, face and body care from Tunisia. Beauty Inspires Confidence. Free delivery.",
      ),
    );
    return { meta: [...page.meta, ...socialMeta(webUrl(heroImage, root?.origin))] };
  },
  component: Home,
});

function Home() {
  const { categories, visibleProducts, bySlug, settings } = useCatalog();
  const { t, locale } = useI18n();
  const localizedProducts = visibleProducts.map((product) => localizeProduct(product, locale));
  const displayCategories = topLevelCategories(categories).map((category) =>
    localizeCategory(category, locale),
  );
  const storyCategory = displayCategories[displayCategories.length - 1];
  const best = localizedProducts.filter((product) => product.tags.includes("bestseller"));
  const fresh = localizedProducts.filter((product) => product.tags.includes("new"));
  const addOn = bySlug.get(settings.addOnSlug);
  const localizedAddOn = addOn ? localizeProduct(addOn, locale) : null;
  const [email, setEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);

  const subscribe = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubscribing(true);
    try {
      const result = await subscribeFn({ data: { email, source: "homepage" } });
      toast.success(
        result.alreadySubscribed
          ? t("You are already part of the circle — merci!")
          : t("Thank you for subscribing!"),
      );
      setEmail("");
    } catch {
      toast.error(t("We couldn't save your email. Please try again."));
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <>
      <section className="bg-blush-gradient overflow-hidden">
        <div className="container-v grid lg:grid-cols-2 gap-10 items-center py-14 md:py-20">
          <div className="animate-rise">
            <p className="eyebrow"><T>Handmade in Tunisia · 100% natural</T></p>
            <h1 className="text-6xl md:text-7xl lg:text-8xl leading-[0.95] mt-4">
              <T>Beauty</T> <em className="text-rosegold-gradient"><T>inspires</T></em> <T>confidence</T>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground max-w-md">
              <T>
                Gentle soaps, mineral bath salts and botanical care, crafted from Tunisian olive oil,
                rose and prickly pear.
              </T>
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-primary">
                <T>Shop now</T>
              </Link>
              <Link to="/about" className="btn-outline">
                <T>Our story</T>
              </Link>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
              <Truck className="size-4 text-primary" />{" "}
              {settings.freeDelivery
                ? t("Free delivery on every order")
                : t("Careful delivery across Tunisia")}
            </p>
          </div>
          <div className="relative animate-rise [animation-delay:150ms]">
            <div className="absolute -inset-6 rounded-[3rem] bg-rosegold-gradient opacity-20 blur-2xl" />
            <img
              src={heroImage}
              alt={t("VELOURA rose soaps and bath salts")}
              width={1600}
              height={1104}
              className="relative rounded-[2.5rem] shadow-soft aspect-[4/3] object-cover"
            />
          </div>
        </div>
      </section>

      <section className="container-v py-20">
        <SectionTitle eyebrow="Explore" title="Shop by category" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {displayCategories.map((category) => (
            <Link key={category.id} to="/shop" search={{ category: category.slug }} className="group text-center">
              <div className="aspect-[3/4] rounded-[2rem] overflow-hidden bg-cream">
                <img
                  src={category.image}
                  alt={category.name}
                  loading="lazy"
                  width={1024}
                  height={1024}
                  className="size-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
              </div>
              <h3 className="text-2xl mt-3">{category.name}</h3>
              <p className="text-sm text-muted-foreground">{category.blurb}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-v py-10">
        <SectionTitle eyebrow="Loved by you" title="Best sellers" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {best.map((product) => (
            <ProductCard key={product.slug} p={product} />
          ))}
        </div>
      </section>

      {localizedAddOn && (
        <section className="container-v py-20">
          <div className="rounded-[2.5rem] bg-secondary grid md:grid-cols-2 overflow-hidden">
            <img
              src={localizedAddOn.image}
              alt={localizedAddOn.name}
              loading="lazy"
              width={1024}
              height={1024}
              className="size-full object-cover aspect-square md:aspect-auto"
            />
            <div className="p-10 md:p-14 flex flex-col justify-center">
              <p className="eyebrow"><T>Special offer</T></p>
              <h2 className="text-4xl md:text-5xl mt-2">
                {t("Add the {name}, save {percent}%", {
                  name: localizedAddOn.name,
                  percent: Math.round(settings.promoRate * 100),
                })}
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                {t("Add our {name} ({price}) to your cart and get", {
                  name: localizedAddOn.name,
                  price: formatTND(localizedAddOn.price),
                })}{" "}
                <strong className="text-primary">
                  {t("{percent}% off every eligible soap, bath salt and body butter", {
                    percent: Math.round(settings.promoRate * 100),
                  })}
                </strong>{" "}
                <T>in your order.</T>
              </p>
              <Link to="/shop" className="btn-primary mt-8 self-start">
                <T>Discover the offer</T>
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="container-v py-10">
        <SectionTitle eyebrow="Just arrived" title="New arrivals" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {fresh.map((product) => (
            <ProductCard key={product.slug} p={product} />
          ))}
        </div>
      </section>

      <section className="bg-cream py-20 mt-16">
        <div className="container-v">
          <SectionTitle eyebrow="From nature" title="Ingredients we trust" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {([
              ["Tunisian olive oil", "Cold-pressed, deeply nourishing"],
              ["Damask rose", "Soothes and perfumes softly"],
              ["Prickly pear oil", "Rich in vitamin E for glow"],
              ["Mineral salts", "Relax and purify the skin"],
            ] as const).map(([title, description]) => (
              <div key={title} className="rounded-3xl bg-card p-8 text-center border border-border">
                <Leaf className="size-8 mx-auto text-accent" />
                <h3 className="text-2xl mt-4">{t(title)}</h3>
                <p className="text-muted-foreground mt-1">{t(description)}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-8">
            <Link to="/ingredients" className="btn-outline">
              <T>All ingredients</T>
            </Link>
          </div>
        </div>
      </section>

      <section className="container-v py-20 grid md:grid-cols-2 gap-12 items-center">
        <img
          src={storyCategory?.image}
          alt={t("VELOURA gift set")}
          loading="lazy"
          width={1024}
          height={1024}
          className="rounded-[2.5rem] shadow-soft"
        />
        <div>
          <p className="eyebrow"><T>Our story</T></p>
          <h2 className="text-5xl mt-2"><T>Born from Tunisian gardens</T></h2>
          <p className="mt-5 text-lg text-muted-foreground">
            <T>
              VELOURA started in a small kitchen, with grandmother's olive oil soap recipe and a love
              for roses. Today every bar is still poured, cut and wrapped by hand.
            </T>
          </p>
          <div className="mt-8 grid grid-cols-3 gap-4 text-center">
            {[
              [HandHeart, "Handmade"],
              [Leaf, "Natural"],
              [Sparkles, "Cruelty-free"],
            ].map(([icon, label]) => {
              const Icon = icon as typeof Leaf;
              return (
                <div key={label as string}>
                  <Icon className="size-7 mx-auto text-primary" />
                  <p className="mt-2">{t(label as string)}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-blush-gradient py-20">
        <div className="container-v">
          <SectionTitle eyebrow="Kind words" title="What our customers say" />
          <div className="grid md:grid-cols-3 gap-6">
            {reviews.slice(0, 3).map((review) => (
              <figure key={review.name} className="rounded-3xl bg-card p-8 border border-border">
                <p className="text-accent">{"★".repeat(review.rating)}</p>
                <blockquote className="font-display text-2xl italic mt-3">“{t(review.text)}”</blockquote>
                <figcaption className="mt-4 text-muted-foreground">
                  {review.name} · {review.city}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="container-v py-20">
        <SectionTitle eyebrow="@veloura.tn" title="Follow our rituals" />
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {localizedProducts.map((product) => (
            <a
              key={product.slug}
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              className="relative group aspect-square rounded-2xl overflow-hidden"
            >
              <img
                src={product.image}
                alt={product.name}
                loading="lazy"
                width={1024}
                height={1024}
                className="size-full object-cover"
              />
              <span className="absolute inset-0 grid place-items-center bg-primary/40 opacity-0 group-hover:opacity-100 transition-opacity">
                <Instagram className="text-primary-foreground" />
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="container-v">
        <div className="rounded-[2.5rem] bg-rosegold-gradient text-primary-foreground p-10 md:p-16 text-center">
          <h2 className="text-4xl md:text-5xl"><T>Join the VELOURA circle</T></h2>
          <p className="mt-3 text-lg opacity-90"><T>Rituals, new launches and members-only offers.</T></p>
          <form onSubmit={subscribe} className="mt-8 flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t("Your email")}
              className="field text-foreground"
            />
            <button className="btn-primary shrink-0" disabled={subscribing}>
              {subscribing ? t("Joining…") : t("Subscribe")}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
