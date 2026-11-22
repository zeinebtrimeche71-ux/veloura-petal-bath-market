import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, Heart, Menu, PackageSearch, Search, ShoppingBag, Truck, User, X } from "lucide-react";
import { useState } from "react";
import logo from "@/assets/logo";
import { LanguageSelector } from "@/components/LanguageSelector";
import { T, useI18n } from "@/i18n/I18nProvider";
import { localizeCategory } from "@/i18n/localize";
import { topLevelCategories, childCategories } from "@/lib/categories";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useCart } from "@/lib/cart";
import { useCatalog } from "@/lib/catalog";

const nav = [
  { to: "/shop", label: "Shop" },
  { to: "/about", label: "About" },
  { to: "/ingredients", label: "Ingredients" },
  { to: "/benefits", label: "Benefits" },
  { to: "/reviews", label: "Reviews" },
  { to: "/journal", label: "Journal" },
  { to: "/contact", label: "Contact" },
] as const;

export function Header() {
  const { count, wishlist } = useCart();
  const { categories, settings } = useCatalog();
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  const search = (event: React.FormEvent) => {
    event.preventDefault();
    setOpen(false);
    navigate({ to: "/shop", search: q.trim() ? { q: q.trim() } : {} });
  };

  return (
    <header className="sticky top-0 z-40">
      <div className="bg-rosegold-gradient text-primary-foreground text-sm text-center py-2 flex items-center justify-center gap-2 px-4">
        <Truck className="size-4 shrink-0 rtl-flip" /> {t(settings.announcement)}
      </div>
      <div className="bg-background/90 backdrop-blur border-b border-border">
        <div className="container-v flex items-center gap-4 h-20">
          <button
            className="lg:hidden p-2"
            onClick={() => setOpen(!open)}
            aria-label={t("Menu")}
            aria-expanded={open}
          >
            {open ? <X /> : <Menu />}
          </button>
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <img src={logo.url} alt={t("VELOURA logo")} width={56} height={56} className="size-14 rounded-full" />
            <span className="hidden sm:block font-display text-2xl tracking-[0.2em] text-primary">
              VELOURA
            </span>
          </Link>
          <nav className="hidden lg:flex items-center gap-6 mx-auto">
            <Popover open={shopOpen} onOpenChange={setShopOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-[0.95rem] text-foreground/80 hover:text-primary transition-colors"
                >
                  {t("Shop")} <ChevronDown className="size-3.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="max-h-[70vh] w-64 overflow-y-auto p-2">
                <Link
                  to="/shop"
                  onClick={() => setShopOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm hover:bg-secondary"
                >
                  <T>All products</T>
                </Link>
                {topLevelCategories(categories).map((category) => {
                  const item = localizeCategory(category, locale);
                  const children = childCategories(categories, category.id);
                  return (
                    <div key={category.id} className="mt-1 border-t border-border/60 pt-1 first:mt-0 first:border-0 first:pt-0">
                      <Link
                        to="/shop"
                        search={{ category: category.slug }}
                        onClick={() => setShopOpen(false)}
                        className="block rounded-lg px-3 py-2 text-sm font-medium hover:bg-secondary"
                      >
                        {item.name}
                      </Link>
                      {children.map((child) => (
                        <Link
                          key={child.id}
                          to="/shop"
                          search={{ category: child.slug }}
                          onClick={() => setShopOpen(false)}
                          className="block rounded-lg px-6 py-1.5 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"
                        >
                          {localizeCategory(child, locale).name}
                        </Link>
                      ))}
                    </div>
                  );
                })}
              </PopoverContent>
            </Popover>
            {nav.filter((item) => item.to !== "/shop").map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="text-[0.95rem] text-foreground/80 hover:text-primary transition-colors"
                activeProps={{ className: "text-primary" }}
              >
                {t(item.label)}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1 ml-auto lg:ml-0">
            <form
              onSubmit={search}
              className="hidden md:flex items-center rounded-full border border-border bg-card px-3"
            >
              <Search className="size-4 text-muted-foreground" />
              <input
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder={t("Search")}
                className="bg-transparent px-2 py-2 w-32 outline-none text-sm"
                aria-label={t("Search products")}
              />
            </form>
            <div className="hidden sm:block">
              <LanguageSelector />
            </div>
            <Link
              to="/track"
              className="hidden sm:grid p-2.5 rounded-full hover:bg-secondary place-items-center"
              aria-label={t("Track order")}
              title={t("Track order")}
            >
              <PackageSearch className="size-5" />
            </Link>
            <Link to="/account" className="p-2.5 rounded-full hover:bg-secondary" aria-label={t("Account")}>
              <User className="size-5" />
            </Link>
            <Link
              to="/account"
              className="p-2.5 rounded-full hover:bg-secondary relative"
              aria-label={t("Wishlist")}
            >
              <Heart className="size-5" />
              {wishlist.length > 0 && <Badge n={wishlist.length} />}
            </Link>
            <Link
              to="/cart"
              className="p-2.5 rounded-full hover:bg-secondary relative"
              aria-label={t("Cart")}
            >
              <ShoppingBag className="size-5" />
              {count > 0 && <Badge n={count} />}
            </Link>
          </div>
        </div>
        {open && (
          <div className="lg:hidden border-t border-border container-v py-4 flex flex-col gap-3 animate-rise">
            <form onSubmit={search} className="flex">
              <input
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder={t("Search products")}
                className="field"
              />
            </form>
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="text-lg font-display"
              >
                {t(item.label)}
              </Link>
            ))}
            <div className="border-s-2 border-border ps-3 flex flex-col gap-2">
              {topLevelCategories(categories).map((category) => (
                <div key={category.id}>
                  <Link
                    to="/shop"
                    search={{ category: category.slug }}
                    onClick={() => setOpen(false)}
                    className="text-base text-foreground/80"
                  >
                    {localizeCategory(category, locale).name}
                  </Link>
                  <div className="ps-3 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                    {childCategories(categories, category.id).map((child) => (
                      <Link
                        key={child.id}
                        to="/shop"
                        search={{ category: child.slug }}
                        onClick={() => setOpen(false)}
                        className="text-xs text-muted-foreground"
                      >
                        {localizeCategory(child, locale).name}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <Link to="/track" onClick={() => setOpen(false)} className="text-lg font-display">
              <T>Track order</T>
            </Link>
            <Link to="/faq" onClick={() => setOpen(false)} className="text-lg font-display">
              <T>FAQ</T>
            </Link>
            <div className="pt-2">
              <LanguageSelector compact />
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

const Badge = ({ n }: { n: number }) => (
  <span className="absolute -top-0.5 -end-0.5 min-w-5 h-5 px-1 rounded-full bg-primary text-primary-foreground text-xs grid place-items-center">
    {n}
  </span>
);
