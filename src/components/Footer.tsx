import { Link, type LinkProps } from "@tanstack/react-router";
import logo from "@/assets/logo";
import { T, useI18n } from "@/i18n/I18nProvider";

const SHOP_LINKS: [NonNullable<LinkProps["to"]>, string][] = [
  ["/shop", "All products"],
  ["/cart", "Cart"],
  ["/account", "Wishlist"],
  ["/track", "Track order"],
];

const DISCOVER_LINKS: [NonNullable<LinkProps["to"]>, string][] = [
  ["/about", "Our story"],
  ["/ingredients", "Ingredients"],
  ["/benefits", "Benefits"],
  ["/journal", "Journal"],
];

const HELP_LINKS: [NonNullable<LinkProps["to"]>, string][] = [
  ["/faq", "FAQ"],
  ["/contact", "Contact"],
  ["/login", "Sign in"],
];

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="bg-blush-gradient mt-24 border-t border-border">
      <div className="container-v py-16 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-1">
          <img src={logo.url} alt={t("VELOURA logo")} width={96} height={96} loading="lazy" className="size-24 rounded-full" />
          <p className="mt-4 font-display text-xl italic text-primary"><T>Beauty Inspires Confidence</T></p>
          <p className="mt-2 text-muted-foreground"><T>Natural skincare handmade in Tunisia.</T></p>
        </div>
        <Col title={t("Shop")} links={SHOP_LINKS} />
        <Col title={t("Discover")} links={DISCOVER_LINKS} />
        <Col title={t("Help")} links={HELP_LINKS} />
      </div>
      <div className="border-t border-border py-6 text-center text-sm text-muted-foreground">
        © 2026 VELOURA · <T>Free delivery</T> · TND
      </div>
    </footer>
  );
}

function Col({ title, links }: { title: string; links: [NonNullable<LinkProps["to"]>, string][] }) {
  const { t } = useI18n();
  return (
    <div>
      <h4 className="text-xl mb-4">{title}</h4>
      <ul className="space-y-2">
        {links.map(([to, label]) => (
          <li key={to + label}>
            <Link to={to} className="text-muted-foreground hover:text-primary">{t(label)}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
