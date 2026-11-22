import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PackageSearch } from "lucide-react";
import { useState } from "react";

import { PageHero } from "@/components/PageHero";
import { seo } from "@/lib/seo";
import { T, useI18n } from "@/i18n/I18nProvider";
import { translate } from "@/i18n/translate";
import type { Locale } from "@/i18n/types";

export const Route = createFileRoute("/track")({
  head: ({ matches }) => {
    const locale = (matches[0]?.loaderData as { locale?: Locale } | undefined)?.locale ?? "en";
    return seo(
      translate(locale, "Track your order"),
      translate(locale, "Follow your VELOURA order with your order number and email."),
    );
  },
  component: Track,
});

function Track() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [number, setNumber] = useState("");
  const [email, setEmail] = useState("");

  return (
    <>
      <PageHero
        eyebrow="Order tracking"
        title="Where is my ritual?"
        text="Enter your order number and the email used at checkout to follow every step."
      />
      <div className="container-v py-14">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            navigate({
              to: "/order/$number",
              params: { number: number.trim().toUpperCase() },
              search: { email: email.trim() },
            });
          }}
          className="max-w-xl mx-auto rounded-3xl bg-card border border-border p-8 grid gap-4 shadow-soft"
        >
          <div className="size-12 rounded-full bg-secondary grid place-items-center text-primary">
            <PackageSearch />
          </div>
          <h2 className="text-3xl"><T>Find your order</T></h2>
          <label className="block">
            <span className="block text-sm text-muted-foreground mb-1"><T>Order number</T></span>
            <input
              required
              value={number}
              onChange={(event) => setNumber(event.target.value)}
              placeholder={t("VLR-2026-0001")}
              className="field"
            />
          </label>
          <label className="block">
            <span className="block text-sm text-muted-foreground mb-1"><T>Email used at checkout</T></span>
            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t("you@example.com")}
              className="field"
            />
          </label>
          <button className="btn-primary"><T>Track order</T></button>
          <p className="text-sm text-muted-foreground text-center">
            <T>Your order number is on the confirmation page and in your account.</T>{" "}
            <Link to="/account" className="text-primary">
              <T>My account</T>
            </Link>
          </p>
        </form>
      </div>
    </>
  );
}
