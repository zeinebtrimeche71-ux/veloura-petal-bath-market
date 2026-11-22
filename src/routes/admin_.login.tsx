import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, KeyRound, Lock, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import logo from "@/assets/logo";
import { LanguageSelector } from "@/components/LanguageSelector";
import { T, useI18n } from "@/i18n/I18nProvider";
import { translate } from "@/i18n/translate";
import type { Locale } from "@/i18n/types";
import { adminLoginFn, adminLoginInfo } from "@/functions/admin";

type LoginSearch = { redirect?: string };

export const Route = createFileRoute("/admin_/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    ...(typeof search['redirect'] === "string" && search['redirect'].startsWith("/")
      ? { redirect: search['redirect'] }
      : {}),
  }),
  head: ({ matches }) => {
    const locale = (matches[0]?.loaderData as { locale?: Locale } | undefined)?.locale ?? "en";
    return {
      meta: [
        { title: `${translate(locale, "Sign in")} | VELOURA atelier` },
        { name: "robots", content: "noindex, nofollow" },
      ],
    };
  },
  component: AdminLogin,
});

function AdminLogin() {
  const { t } = useI18n();
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const { data: info } = useQuery({
    queryKey: ["admin", "login-info"],
    queryFn: () => adminLoginInfo(),
    staleTime: Infinity,
  });

  const login = useMutation({
    mutationFn: (input: { email: string; password: string }) => adminLoginFn({ data: input }),
    onSuccess: async (result) => {
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      queryClient.clear();
      toast.success(t("Welcome to the atelier"));
      await navigate({ to: redirect ?? "/admin" });
    },
    onError: () => setError(t("We couldn't sign you in. Please try again.")),
  });

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr] bg-background">
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-rosegold-gradient text-primary-foreground p-12">
        <div className="absolute -top-24 -right-24 size-72 rounded-full bg-white/15 blur-2xl" />
        <div className="absolute bottom-0 -left-16 size-64 rounded-full bg-black/10 blur-2xl" />
        <div className="relative">
          <img
            src={logo.url}
            alt="VELOURA"
            width={72}
            height={72}
            className="size-18 rounded-full ring-2 ring-white/40"
          />
          <p className="font-display text-3xl tracking-[0.28em] mt-6">VELOURA</p>
          <p className="text-sm uppercase tracking-[0.3em] opacity-80 mt-1">
            <T>Atelier admin</T>
          </p>
        </div>
        <div className="relative max-w-md">
          <h2 className="font-display text-5xl leading-tight"><T>Run the atelier with calm.</T></h2>
          <p className="mt-4 text-lg opacity-90">
            <T>Orders, stock, customers and the little details that make VELOURA feel handmade — all in one quiet workspace.</T>
          </p>
          <ul className="mt-8 space-y-3 text-sm">
            {[
              "Live order pipeline with one-click transitions",
              "Stock-aware catalogue with promo rules intact",
              "Customer book, messages and review moderation",
            ].map((line) => (
              <li key={line} className="flex items-center gap-3">
                <Sparkles className="size-4 shrink-0" /> {t(line)}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs opacity-70">
          <T>Prices in TND · Free delivery across Tunisia · Made by hand in Tunis</T>
        </p>
      </div>

      <div className="relative flex items-center justify-center p-6 sm:p-12">
        <div className="absolute right-6 top-6 sm:right-12 sm:top-12">
          <LanguageSelector compact />
        </div>
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <img src={logo.url} alt="VELOURA" width={48} height={48} className="size-12 rounded-full" />
            <div>
              <p className="font-display text-2xl tracking-[0.2em] text-primary leading-none">VELOURA</p>
              <p className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground mt-1">
                <T>Atelier admin</T>
              </p>
            </div>
          </div>

          <p className="text-[0.7rem] uppercase tracking-[0.24em] text-primary/80 font-medium">
            <T>Staff access</T>
          </p>
          <h1 className="font-display text-4xl mt-2"><T>Sign in</T></h1>
          <p className="text-muted-foreground mt-2">
            <T>Use your administrator credentials to open the dashboard.</T>
          </p>

          <form
            className="mt-8 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              setError(null);
              const form = new FormData(event.currentTarget);
              login.mutate({
                email: String(form.get("email") ?? ""),
                password: String(form.get("password") ?? ""),
              });
            }}
          >
            <label className="block">
              <span className="block text-sm text-muted-foreground mb-1.5"><T>Email</T></span>
              <span className="flex items-center gap-2 rounded-xl border border-input bg-card px-3 h-11">
                <Mail className="size-4 text-muted-foreground shrink-0" />
                <input
                  required
                  name="email"
                  type="email"
                  autoComplete="username"
                  defaultValue={info?.usingDefaults ? info.email : ""}
                  placeholder="admin@veloura.tn"
                  className="bg-transparent outline-none w-full text-sm"
                />
              </span>
            </label>

            <label className="block">
              <span className="block text-sm text-muted-foreground mb-1.5"><T>Password</T></span>
              <span className="flex items-center gap-2 rounded-xl border border-input bg-card px-3 h-11">
                <Lock className="size-4 text-muted-foreground shrink-0" />
                <input
                  required
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="bg-transparent outline-none w-full text-sm"
                />
              </span>
            </label>

            {error && (
              <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
            )}

            <button
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground h-11 text-sm font-medium hover:bg-primary/90 disabled:opacity-60"
              disabled={login.isPending}
            >
              {login.isPending ? t("Opening the atelier…") : t("Enter dashboard")}
              {!login.isPending && <ArrowRight className="size-4" />}
            </button>
          </form>

          {info?.usingDefaults && (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="flex items-center gap-2 font-medium">
                <ShieldCheck className="size-4" /> <T>Demo credentials</T>
              </p>
              <p className="mt-2 flex items-center gap-2">
                <Mail className="size-3.5" /> {info.email}
              </p>
              <p className="mt-1 flex items-center gap-2">
                <KeyRound className="size-3.5" /> {info.password}
              </p>
              <p className="mt-2 text-xs text-amber-800/80">
                <T>Set</T> <code className="font-mono">ADMIN_EMAIL</code> <T>and</T>{" "}
                <code className="font-mono">ADMIN_PASSWORD</code> <T>in your environment before going live.</T>
              </p>
            </div>
          )}

          <div className="mt-8 flex items-center justify-between text-sm text-muted-foreground">
            <Link to="/" className="hover:text-primary">
              ← <T>Back to storefront</T>
            </Link>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="size-3.5" /> <T>http-only session</T>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
