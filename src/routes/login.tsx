import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import logo from "@/assets/logo";

import { queryKeys } from "@/lib/queries";
import { seo } from "@/lib/seo";
import { customerLoginFn, customerRegisterFn } from "@/functions/storefront";
import { T, useI18n } from "@/i18n/I18nProvider";
import { translate } from "@/i18n/translate";
import type { Locale } from "@/i18n/types";

type LoginSearch = { mode?: "login" | "register"; redirect?: string };

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    ...(search['mode'] === "register" ? { mode: "register" as const } : {}),
    ...(typeof search['redirect'] === "string" && search['redirect'].startsWith("/")
      ? { redirect: search['redirect'] }
      : {}),
  }),
  head: ({ matches }) => {
    const locale = (matches[0]?.loaderData as { locale?: Locale } | undefined)?.locale ?? "en";
    return seo(
      translate(locale, "Sign in"),
      translate(locale, "Sign in or create your VELOURA account."),
    );
  },
  component: Login,
});

function Login() {
  const { mode: initialMode = "login", redirect } = Route.useSearch();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [error, setError] = useState<string | null>(null);
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const finish = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.customer });
    toast.success(mode === "login" ? t("Welcome back") : t("Your account is ready"));
    navigate({ to: redirect ?? "/account" });
  };

  const login = useMutation({
    mutationFn: (data: { email: string; password: string }) => customerLoginFn({ data }),
    onSuccess: (result) => {
      if (!result.ok) {
        setError(t(result.error));
        return;
      }
      setError(null);
      void finish();
    },
    onError: () => setError(t("We couldn't sign you in. Please try again.")),
  });

  const register = useMutation({
    mutationFn: (data: {
      name: string;
      email: string;
      phone: string;
      city: string;
      password: string;
    }) => customerRegisterFn({ data }),
    onSuccess: (result) => {
      if (!result.ok) {
        setError(t(result.error));
        return;
      }
      setError(null);
      void finish();
    },
    onError: () => setError(t("We couldn't create your account. Please try again.")),
  });

  const pending = login.isPending || register.isPending;

  return (
    <div className="bg-blush-gradient py-20">
      <div className="container-v max-w-md">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setError(null);
            const form = new FormData(event.currentTarget);
            if (mode === "login") {
              login.mutate({
                email: String(form.get("email") ?? ""),
                password: String(form.get("password") ?? ""),
              });
            } else {
              register.mutate({
                name: String(form.get("name") ?? ""),
                email: String(form.get("email") ?? ""),
                phone: String(form.get("phone") ?? ""),
                city: String(form.get("city") ?? ""),
                password: String(form.get("password") ?? ""),
              });
            }
          }}
          className="rounded-[2rem] bg-card border border-border p-8 grid gap-4 shadow-soft"
        >
          <img src={logo.url} alt="VELOURA" width={80} height={80} className="size-20 mx-auto rounded-full" />
          <h1 className="text-4xl text-center">
            {mode === "login" ? t("Welcome back") : t("Create account")}
          </h1>
          <p className="text-center text-muted-foreground text-sm">
            {mode === "login"
              ? t("Sign in to follow your orders and keep your wishlist.")
              : t("One account for your orders, addresses and rituals.")}
          </p>

          {mode === "register" && (
            <input required name="name" placeholder={t("Full name")} autoComplete="name" className="field" />
          )}
          <input
            required
            name="email"
            type="email"
            placeholder={t("Email")}
            autoComplete="email"
            className="field"
          />
          {mode === "register" && (
            <div className="grid grid-cols-2 gap-3">
              <input name="phone" placeholder={t("Phone")} autoComplete="tel" className="field" />
              <input name="city" placeholder={t("City")} autoComplete="address-level2" className="field" />
            </div>
          )}
          <input
            required
            name="password"
            type="password"
            placeholder={t("Password")}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={mode === "register" ? 8 : undefined}
            className="field"
          />
          {mode === "register" && (
            <p className="text-xs text-muted-foreground"><T>Use at least 8 characters.</T></p>
          )}

          {error && (
            <p className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
          )}

          <button className="btn-primary disabled:opacity-60" disabled={pending}>
            {pending ? t("Please wait…") : mode === "login" ? t("Sign in") : t("Create account")}
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode(mode === "login" ? "register" : "login");
            }}
            className="text-primary text-sm"
          >
            {mode === "login"
              ? t("New here? Create an account")
              : t("Already have an account? Sign in")}
          </button>
          <Link to="/track" className="text-center text-sm text-muted-foreground hover:text-primary">
            <T>Track a guest order instead</T>
          </Link>
        </form>
      </div>
    </div>
  );
}
