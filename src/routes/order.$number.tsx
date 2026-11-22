import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { OrderDetailsView } from "@/components/OrderDetailsView";
import { seo } from "@/lib/seo";
import { trackOrderFn } from "@/functions/storefront";
import { T, useI18n } from "@/i18n/I18nProvider";
import { translate } from "@/i18n/translate";
import type { Locale } from "@/i18n/types";

type OrderSearch = { email?: string };

export const Route = createFileRoute("/order/$number")({
  validateSearch: (search: Record<string, unknown>): OrderSearch => ({
    ...(typeof search['email'] === "string" && search['email'] ? { email: search['email'] } : {}),
  }),
  head: ({ params, matches }) => {
    const locale = (matches[0]?.loaderData as { locale?: Locale } | undefined)?.locale ?? "en";
    return seo(
      translate(locale, "Order {number}", { number: params.number }),
      translate(locale, "Follow your VELOURA order from the atelier to your door."),
    );
  },
  component: OrderPage,
});

function OrderPage() {
  const { number } = Route.useParams();
  const { email } = Route.useSearch();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [emailInput, setEmailInput] = useState(email ?? "");

  const orderQuery = useQuery({
    queryKey: ["order", number, email],
    queryFn: () => trackOrderFn({ data: { number, email: email ?? "" } }),
    enabled: Boolean(email),
    retry: false,
  });

  const order = orderQuery.data?.order ?? null;

  return (
    <div className="container-v py-14">
      <div className="text-center mb-10">
        <p className="eyebrow"><T>Order confirmation</T></p>
        <h1 className="text-5xl mt-2">
          {order ? t("Thank you, beautiful") : t("Order {number}", { number })}
        </h1>
        {order && (
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
            <T>
              We've received your order. We'll call you to confirm the delivery details — you pay in cash
              when it arrives.
            </T>
          </p>
        )}
      </div>

      {!email || (!orderQuery.isLoading && !order) ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            navigate({ to: "/order/$number", params: { number }, search: { email: emailInput.trim() } });
          }}
          className="max-w-md mx-auto rounded-3xl bg-card border border-border p-8 space-y-4"
        >
          <p className="text-muted-foreground">
            {email
              ? t("We couldn't find that order with this email.")
              : t("Enter the email used at checkout to view this order.")}
          </p>
          <label className="block">
            <span className="block text-sm text-muted-foreground mb-1"><T>Email address</T></span>
            <input
              required
              type="email"
              value={emailInput}
              onChange={(event) => setEmailInput(event.target.value)}
              className="field"
              placeholder={t("you@example.com")}
            />
          </label>
          <button className="btn-primary w-full"><T>View order</T></button>
          <Link to="/track" className="block text-center text-sm text-primary">
            <T>Track another order</T>
          </Link>
        </form>
      ) : orderQuery.isLoading ? (
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="h-40 rounded-3xl bg-card border border-border animate-pulse" />
          <div className="h-64 rounded-3xl bg-card border border-border animate-pulse" />
        </div>
      ) : order ? (
        <>
          <OrderDetailsView order={order} />
          <div className="text-center mt-10">
            <Link to="/shop" className="btn-primary">
              <T>Continue shopping</T>
            </Link>
          </div>
        </>
      ) : null}
    </div>
  );
}
