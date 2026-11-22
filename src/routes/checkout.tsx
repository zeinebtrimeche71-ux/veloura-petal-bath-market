import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Lock, Truck, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { T, useI18n } from "@/i18n/I18nProvider";
import { translate } from "@/i18n/translate";
import type { Locale } from "@/i18n/types";
import { useCart } from "@/lib/cart";
import { customerQuery } from "@/lib/queries";
import { OrderSummary } from "@/components/OrderSummary";
import { seo } from "@/lib/seo";
import { placeOrderFn } from "@/functions/storefront";

export const Route = createFileRoute("/checkout")({
  head: ({ matches }) => {
    const locale = (matches[0]?.loaderData as { locale?: Locale } | undefined)?.locale ?? "en";
    return seo(
      translate(locale, "Checkout"),
      translate(locale, "Complete your VELOURA order. Cash on delivery, free delivery."),
    );
  },
  component: Checkout,
});

const checkoutSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().min(6, "Enter a phone number we can reach you on"),
  address: z.string().trim().min(5, "Enter your full delivery address"),
  city: z.string().trim().min(2, "Enter your city"),
  postalCode: z.string().trim().max(20).optional(),
  notes: z.string().trim().max(500).optional(),
  paymentMethod: z.literal("cod"),
});

type CheckoutValues = z.infer<typeof checkoutSchema>;

function Checkout() {
  const { lines, clear, totals } = useCart();
  const { t } = useI18n();
  const navigate = useNavigate();
  const { data: customerSpace } = useQuery(customerQuery);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      postalCode: "",
      notes: "",
      paymentMethod: "cod",
    },
  });

  useEffect(() => {
    if (!customerSpace?.customer) return;
    const [firstName = "", ...rest] = customerSpace.customer.name.split(" ");
    form.reset((current) => ({
      ...current,
      firstName: current.firstName || firstName,
      lastName: current.lastName || rest.join(" "),
      email: current.email || customerSpace.customer.email,
      phone: current.phone || customerSpace.customer.phone,
      city: current.city || customerSpace.customer.city,
    }));
    // Only prefill once when the session arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerSpace?.customer?.id]);

  if (!lines.length) {
    return (
      <div className="container-v py-28 text-center">
        <h1 className="text-4xl"><T>Nothing to check out yet</T></h1>
        <p className="mt-3 text-muted-foreground"><T>Add a few rituals to your cart first.</T></p>
        <Link to="/shop" className="btn-primary mt-6">
          <T>Continue shopping</T>
        </Link>
      </div>
    );
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      const result = await placeOrderFn({
        data: {
          lines: lines.map((line) => ({ slug: line.slug, qty: line.qty })),
          customer: {
            firstName: values.firstName,
            lastName: values.lastName,
            email: values.email,
            phone: values.phone,
            address: values.address,
            city: values.city,
            postalCode: values.postalCode ?? "",
            notes: values.notes ?? "",
          },
          paymentMethod: "cod",
        },
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      clear();
      toast.success(t("Order received — thank you!"));
      navigate({
        to: "/order/$number",
        params: { number: result.order.number },
        search: { email: result.order.customer.email },
      });
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t("Something went wrong. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  });

  const errors = form.formState.errors;

  return (
    <div className="container-v py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <p className="eyebrow"><T>Almost yours</T></p>
          <h1 className="text-5xl mt-2"><T>Checkout</T></h1>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Lock className="size-4 text-primary" /> <T>Secure checkout · free delivery</T>
        </div>
      </div>

      <form onSubmit={onSubmit} className="grid lg:grid-cols-[1fr_380px] gap-8">
        <div className="space-y-8">
          <fieldset className="rounded-3xl bg-card border border-border p-6">
            <legend className="font-display text-2xl px-2"><T>Delivery details</T></legend>
            <div className="grid sm:grid-cols-2 gap-4 mt-2">
              <Field label={t("First name")} error={errors.firstName?.message && t(errors.firstName.message)}>
                <input {...form.register("firstName")} autoComplete="given-name" className="field" />
              </Field>
              <Field label={t("Last name")} error={errors.lastName?.message && t(errors.lastName.message)}>
                <input {...form.register("lastName")} autoComplete="family-name" className="field" />
              </Field>
              <Field label={t("Email")} error={errors.email?.message && t(errors.email.message)}>
                <input {...form.register("email")} type="email" autoComplete="email" className="field" />
              </Field>
              <Field label={t("Phone")} error={errors.phone?.message && t(errors.phone.message)}>
                <input {...form.register("phone")} type="tel" autoComplete="tel" className="field" placeholder="+216" />
              </Field>
              <Field label={t("Address")} error={errors.address?.message && t(errors.address.message)} className="sm:col-span-2">
                <input {...form.register("address")} autoComplete="street-address" className="field" />
              </Field>
              <Field label={t("City")} error={errors.city?.message && t(errors.city.message)}>
                <input {...form.register("city")} autoComplete="address-level2" className="field" />
              </Field>
              <Field label={t("Postal code")} error={errors.postalCode?.message && t(errors.postalCode.message)}>
                <input {...form.register("postalCode")} autoComplete="postal-code" className="field" />
              </Field>
              <Field label={t("Delivery notes (optional)")} error={errors.notes?.message && t(errors.notes.message)} className="sm:col-span-2">
                <textarea {...form.register("notes")} rows={3} className="field" placeholder={t("Landmark, preferred time…")} />
              </Field>
            </div>
          </fieldset>

          <fieldset className="rounded-3xl bg-card border border-border p-6 space-y-3">
            <legend className="font-display text-2xl px-2"><T>Payment</T></legend>
            <div className="flex gap-3 rounded-2xl border border-primary bg-secondary p-4">
              <span className="flex-1">
                <span className="font-medium flex items-center gap-2">
                  <Wallet className="size-4 text-primary" /> <T>Cash on delivery</T>
                </span>
                <span className="block text-sm text-muted-foreground">
                  <T>Pay in cash when your parcel arrives. We'll call to confirm first.</T>
                </span>
              </span>
            </div>
          </fieldset>

          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Truck className="size-4 text-primary" /> <T>Delivered in 2–4 working days across Tunisia.</T>
          </p>
        </div>

        <OrderSummary>
          <button className="btn-primary w-full disabled:opacity-60" disabled={submitting}>
            {submitting
              ? t("Placing order…")
              : `${t("Place order")} · ${totals.total.toFixed(3).replace(".", ",")} TND`}
          </button>
          <p className="text-xs text-muted-foreground text-center">
            <T>By placing your order you agree to our delivery and returns policy.</T>
          </p>
        </OrderSummary>
      </form>
    </div>
  );
}

function Field({
  label,
  error,
  children,
  className,
}: {
  label: string;
  error?: string | false | undefined;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="block text-sm text-muted-foreground mb-1">{label}</span>
      {children}
      {error && <span className="block text-xs text-destructive mt-1">{error}</span>}
    </label>
  );
}
