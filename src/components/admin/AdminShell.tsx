import { Link, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Bell,
  ChevronRight,
  Command,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Star,
  Store,
  Tags,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import logo from "@/assets/logo";
import { cn } from "@/lib/utils";
import { adminOverviewQuery, adminSettingsQuery } from "@/lib/admin-queries";
import { queryKeys } from "@/lib/queries";
import { adminLogoutFn } from "@/functions/admin";
import { Button } from "@/components/ui/button";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useI18n } from "@/i18n/I18nProvider";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/admin/ui";

type AdminPath =
  | "/admin"
  | "/admin/orders"
  | "/admin/products"
  | "/admin/categories"
  | "/admin/customers"
  | "/admin/messages"
  | "/admin/reviews"
  | "/admin/settings";

const ADMIN_PATHS = new Set<string>([
  "/admin",
  "/admin/orders",
  "/admin/products",
  "/admin/categories",
  "/admin/customers",
  "/admin/messages",
  "/admin/reviews",
  "/admin/settings",
]);

type NavItem = {
  to: AdminPath;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
};

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Commerce",
    items: [
      { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
      { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
      { to: "/admin/products", label: "Products", icon: Package },
      { to: "/admin/categories", label: "Categories", icon: Tags },
      { to: "/admin/customers", label: "Customers", icon: Users },
    ],
  },
  {
    label: "Content",
    items: [
      { to: "/admin/messages", label: "Messages", icon: MessageSquare },
      { to: "/admin/reviews", label: "Reviews", icon: Star },
    ],
  },
  {
    label: "System",
    items: [{ to: "/admin/settings", label: "Settings", icon: Settings }],
  },
];

const BREADCRUMB_LABELS: Record<string, string> = {
  admin: "Admin",
  orders: "Orders",
  products: "Products",
  categories: "Categories",
  customers: "Customers",
  messages: "Messages",
  reviews: "Reviews",
  settings: "Settings",
};

export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  const { t } = useI18n();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const { data: overview } = useQuery(adminOverviewQuery(30));
  const { data: settings } = useQuery(adminSettingsQuery);

  const logout = useMutation({
    mutationFn: () => adminLogoutFn(),
    onSuccess: async () => {
      queryClient.clear();
      toast.success(t("Signed out of the atelier"));
      await router.invalidate();
      navigate({ to: "/admin/login" });
    },
  });

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const badges = useMemo(
    () => ({
      "/admin/orders": overview?.pendingOrders ?? 0,
      "/admin/messages": overview?.newMessages ?? 0,
      "/admin/reviews": overview?.pendingReviews ?? 0,
    }),
    [overview],
  );

  const breadcrumb = useMemo(() => {
    const segments = pathname.split("/").filter(Boolean);
    return segments.map((segment, index) => ({
      label: BREADCRUMB_LABELS[segment] ?? (index === segments.length - 1 ? "Detail" : segment),
      to: `/${segments.slice(0, index + 1).join("/")}`,
    }));
  }, [pathname, t]);

  const initials = email.slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-[oklch(0.975_0.008_60)]">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 border-r border-border bg-card flex flex-col transition-transform duration-300 lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center gap-3 px-5 h-20 border-b border-border">
          <img src={logo.url} alt="VELOURA" width={44} height={44} className="size-11 rounded-full" />
          <div className="min-w-0">
            <p className="font-display text-xl tracking-[0.14em] text-primary leading-none">VELOURA</p>
            <p className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground mt-1">
              {t("Atelier admin")}
            </p>
          </div>
          <button
            className="ml-auto lg:hidden p-1.5 rounded-lg hover:bg-secondary"
            onClick={() => setMobileOpen(false)}
            aria-label={t("Close menu")}
          >
            <X className="size-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground mb-2">
                {t(group.label)}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const active = item.exact
                    ? pathname === item.to
                    : pathname === item.to || pathname.startsWith(`${item.to}/`);
                  const badge = badges[item.to as keyof typeof badges];
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors",
                          active
                            ? "bg-secondary text-primary font-medium"
                            : "text-foreground/75 hover:bg-secondary/60 hover:text-foreground",
                        )}
                      >
                        <Icon className="size-4 shrink-0" />
                        <span className="flex-1">{t(item.label)}</span>
                        {badge ? (
                          <span className="min-w-5 h-5 px-1.5 grid place-items-center rounded-full bg-primary text-primary-foreground text-[0.65rem]">
                            {badge}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-border space-y-2">
          <div className="flex items-center gap-2 rounded-xl bg-secondary/60 px-3 py-2 text-xs">
            <span
              className={cn(
                "size-2 rounded-full",
                settings?.storeOpen === false ? "bg-rose-500" : "bg-emerald-500",
              )}
            />
            <span className="text-muted-foreground">
              {settings?.storeOpen === false ? t("Store is closed") : t("Store is open")}
            </span>
          </div>
          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-muted-foreground hover:bg-secondary/60"
          >
            <Store className="size-3.5" /> {t("View storefront")}
            <ArrowUpRight className="size-3.5 ml-auto" />
          </Link>
        </div>
      </aside>

      <div className="lg:pl-64 min-h-screen flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-border bg-background/85 backdrop-blur flex items-center gap-3 px-4 md:px-6">
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-secondary"
            onClick={() => setMobileOpen(true)}
            aria-label={t("Open menu")}
          >
            <Menu className="size-5" />
          </button>

          <nav className="hidden sm:flex items-center gap-1 text-sm min-w-0">
            {breadcrumb.map((crumb, index) => (
              <span key={crumb.to} className="flex items-center gap-1 min-w-0">
                {index > 0 && <ChevronRight className="size-3.5 text-muted-foreground/60 shrink-0" />}
                {index === breadcrumb.length - 1 || !ADMIN_PATHS.has(crumb.to) ? (
                  <span
                    className={
                      index === breadcrumb.length - 1 ? "font-medium truncate" : "text-muted-foreground truncate"
                    }
                  >
                    {t(crumb.label)}
                  </span>
                ) : (
                  <Link
                    to={crumb.to as AdminPath}
                    className="text-muted-foreground hover:text-primary truncate"
                  >
                    {t(crumb.label)}
                  </Link>
                )}
              </span>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              onClick={() => setCommandOpen(true)}
              className="hidden md:flex items-center gap-2 rounded-xl border border-border bg-card px-3 h-9 text-sm text-muted-foreground hover:border-primary/40"
            >
              <Search className="size-4" />
              <span>{t("Search…")}</span>
              <kbd className="ml-4 inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[0.65rem]">
                <Command className="size-3" /> K
              </kbd>
            </button>

            <Popover>
              <PopoverTrigger asChild>
                <button
                  className="relative grid size-9 place-items-center rounded-xl hover:bg-secondary"
                  aria-label={t("Notifications")}
                >
                  <Bell className="size-4" />
                  {(overview?.pendingOrders ?? 0) + (overview?.newMessages ?? 0) > 0 && (
                    <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" />
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0">
                <div className="px-4 py-3 border-b border-border">
                  <p className="font-medium text-sm">{t("Needs attention")}</p>
                </div>
                <ul className="divide-y divide-border/60 text-sm max-h-80 overflow-y-auto">
                  <NotificationRow
                    label={t("{count} orders waiting to be confirmed", {
                      count: overview?.pendingOrders ?? 0,
                    })}
                    to="/admin/orders"
                  />
                  <NotificationRow
                    label={t("{count} unread customer messages", {
                      count: overview?.newMessages ?? 0,
                    })}
                    to="/admin/messages"
                  />
                  <NotificationRow
                    label={t("{count} reviews to moderate", {
                      count: overview?.pendingReviews ?? 0,
                    })}
                    to="/admin/reviews"
                  />
                  <NotificationRow
                    label={t("{count} products low on stock", {
                      count: overview?.lowStock.length ?? 0,
                    })}
                    to="/admin/products"
                  />
                </ul>
              </PopoverContent>
            </Popover>

            <LanguageSelector compact />

            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-border bg-card h-9 px-3 text-sm hover:border-primary/40"
            >
              {t("View store")} <ExternalLink className="size-3.5" />
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="size-9 rounded-full bg-primary text-primary-foreground text-xs font-medium grid place-items-center"
                  aria-label={t("Account menu")}
                >
                  {initials}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <p className="text-sm font-medium">{t("Store administrator")}</p>
                  <p className="text-xs text-muted-foreground truncate">{email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/admin/settings">
                    <Settings className="size-4" /> {t("Store settings")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/">
                    <Store className="size-4" /> {t("View storefront")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => logout.mutate()}
                  disabled={logout.isPending}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="size-4" /> {t("Sign out")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 md:px-6 md:py-8">{children}</main>

        <footer className="px-6 py-4 text-xs text-muted-foreground border-t border-border flex flex-wrap gap-2 justify-between">
          <span>{t("VELOURA atelier · admin workspace")}</span>
          <span>{t("Prices in TND · Free delivery across Tunisia")}</span>
        </footer>
      </div>

      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder={t("Jump to a page or search…")} />
        <CommandList>
          <CommandEmpty>{t("No results found.")}</CommandEmpty>
          <CommandGroup heading={t("Navigate")}>
            {NAV_GROUPS.flatMap((group) => group.items).map((item) => {
              const Icon = item.icon;
              return (
                <CommandItem
                  key={item.to}
                  value={`${t(item.label)} ${item.to}`}
                  onSelect={() => {
                    setCommandOpen(false);
                    navigate({ to: item.to });
                  }}
                >
                  <Icon className="size-4" />
                  {t(item.label)}
                </CommandItem>
              );
            })}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading={t("Actions")}>
            <CommandItem
              value="storefront view store"
              onSelect={() => {
                setCommandOpen(false);
                navigate({ to: "/" });
              }}
            >
              <Store className="size-4" /> {t("View storefront")}
            </CommandItem>
            <CommandItem
              value="new product add"
              onSelect={() => {
                setCommandOpen(false);
                navigate({ to: "/admin/products", search: { new: "1" } });
              }}
            >
              <Package className="size-4" /> {t("Add a product")}
            </CommandItem>
            <CommandItem
              value="new category add"
              onSelect={() => {
                setCommandOpen(false);
                navigate({ to: "/admin/categories", search: { new: "1" } });
              }}
            >
              <Tags className="size-4" /> {t("Add a category")}
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  );
}

function NotificationRow({ label, to }: { label: string; to: AdminPath }) {
  return (
    <li>
      <Link to={to} className="block px-4 py-3 hover:bg-secondary/60">
        {label}
      </Link>
    </li>
  );
}

export function AdminActionButton({
  children,
  onClick,
  variant = "outline",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "default" | "outline" | "ghost";
}) {
  return (
    <Button variant={variant} size="sm" onClick={onClick}>
      {children}
    </Button>
  );
}

export { Badge };
