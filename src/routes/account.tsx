import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Package, UserRound } from "lucide-react";
import { toast } from "sonner";

import { PageHero } from "@/components/PageHero";
import { ProductCard } from "@/components/ProductCard";
import { OrderStatusBadge } from "@/components/OrderDetailsView";
import { useCart } from "@/lib/cart";
import { useCatalog } from "@/lib/catalog";
import { customerQuery, queryKeys } from "@/lib/queries";
import { formatTND } from "@/lib/products";
import { seo } from "@/lib/seo";
import { customerLogoutFn } from "@/functions/storefront";
import { T, useI18n } from "@/i18n/I18nProvider";
import { translate } from "@/i18n/translate";
import type { Locale } from "@/i18n/types";

export const Route = createFileRoute("/account")({
  head: ({ matches }) => {
    const locale = (matches[0]?.loaderData as { locale?: Locale } | undefined)?.locale ?? "en";
    return seo(
      translate(locale, "My account"),
      translate(locale, "Your VELOURA orders, wishlist and details."),
    );
  },
  component: Account,
});

function Account() {
  const { wishlist } = useCart();
  const { bySlug } = useCatalog();
  const { t, formatDateOnly } = useI18n();
  const { data: space, isLoading } = useQuery(customerQuery);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const logout = useMutation({
    mutationFn: () => customerLogoutFn(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.customer });
      toast.success(t("Signed out"));
      navigate({ to: "/" });
    },
  });

  const wishlistItems = wishlist
    .map((slug) => bySlug.get(slug))
    .filter((product): product is NonNullable<typeof product> => Boolean(product));

  return (
    <>
      <PageHero
        eyebrow="My account"
        title={
          space?.customer
            ? t("Hello, {name}", { name: space.customer.name.split(" ")[0] ?? "" })
            : t("Hello, beautiful")
        }
        text={
          space?.customer
            ? t("Your orders, wishlist and details in one place.")
            : t("Sign in to see your orders and saved addresses.")
        }
      />
      <div className="container-v py-12 grid lg:grid-cols-[280px_1fr] gap-8">
        <aside className="rounded-3xl bg-card border border-border p-6 h-fit space-y-4">
          <p className="font-display text-2xl"><T>My space</T></p>
          {space?.customer ? (
            <>
              <div className="text-sm space-y-1">
                <p className="font-medium flex items-center gap-2">
                  <UserRound className="size-4 text-primary" /> {space.customer.name}
                </p>
                <p className="text-muted-foreground">{space.customer.email}</p>
                {space.customer.phone && <p className="text-muted-foreground">{space.customer.phone}</p>}
                {space.customer.city && <p className="text-muted-foreground">{space.customer.city}</p>}
              </div>
              <Link to="/track" className="btn-outline w-full">
                <T>Track an order</T>
              </Link>
              <button
                onClick={() => logout.mutate()}
                disabled={logout.isPending}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-border py-2 text-sm text-muted-foreground hover:text-destructive"
              >
                <LogOut className="size-4" /> {logout.isPending ? t("Signing out…") : t("Sign out")}
              </button>
            </>
          ) : (
            <>
              <p className="text-muted-foreground">
                {isLoading ? t("Checking your session…") : t("Orders · Addresses · Details")}
              </p>
              <Link to="/login" className="btn-primary w-full">
                <T>Sign in</T>
              </Link>
              <Link to="/login" search={{ mode: "register" }} className="btn-outline w-full">
                <T>Create account</T>
              </Link>
            </>
          )}
        </aside>

        <section>
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <h2 className="text-4xl"><T>My orders</T></h2>
            {space?.customer && (
              <Link to="/shop" className="text-sm text-primary">
                <T>Shop again →</T>
              </Link>
            )}
          </div>

          {space?.orders.length ? (
            <div className="space-y-3">
              {space.orders.map((order) => (
                <Link
                  key={order.id}
                  to="/order/$number"
                  params={{ number: order.number }}
                  search={{ email: order.customer.email }}
                  className="block rounded-3xl bg-card border border-border p-5 hover:shadow-soft transition-shadow"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-medium flex items-center gap-2">
                        <Package className="size-4 text-primary" /> {order.number}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatDateOnly(order.createdAt)} · {order.items.length}{" "}
                        {t(order.items.length === 1 ? "item" : "items")}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-primary font-medium">{formatTND(order.total)}</span>
                      <OrderStatusBadge status={order.status} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-lg">
              {space?.customer
                ? t("No orders yet — your first ritual is waiting.")
                : t("Sign in to see your order history, or track a guest order with your order number.")}
            </p>
          )}

          <h2 className="text-4xl mt-14 mb-6"><T>My wishlist</T></h2>
          {wishlistItems.length ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlistItems.map((product) => (
                <ProductCard key={product.slug} p={product} />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-lg">
              <T>Tap the heart on any product to save it here.</T>
            </p>
          )}
        </section>
      </div>
    </>
  );
}
