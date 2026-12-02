import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { getStorefrontContextFn } from "../functions/locale";
import { canonicalHead, noIndex, publicPagePaths, socialMeta } from "../lib/seo";
import { I18nProvider } from "../i18n/I18nProvider";
import { T } from "../i18n/I18nProvider";
import { localeDirection, type Locale } from "../i18n/types";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { CartProvider } from "../lib/cart";
import { CatalogProvider } from "../lib/catalog";
import { storefrontQuery } from "../lib/queries";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Toaster } from "../components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground"><T>Page not found</T></h2>
        <p className="mt-2 text-sm text-muted-foreground">
          <T>The page you're looking for doesn't exist or has been moved.</T>
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <T>Go home</T>
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          <T>This page didn't load</T>
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          <T>Something went wrong on our end. You can try refreshing or head back home.</T>
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <T>Try again</T>
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            <T>Go home</T>
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: async ({ context }) => {
    const [catalog, storefrontContext] = await Promise.all([
      context.queryClient.ensureQueryData(storefrontQuery),
      getStorefrontContextFn(),
    ]);
    return { catalog, ...storefrontContext };
  },
  head: ({ matches, loaderData }) => {
    const routeId = matches.at(-1)?.routeId as string | undefined;
    const publicPath = publicPagePaths.find((path) => path === routeId);
    const hasOwnIndexing = routeId === "/shop" || routeId === "/product/$slug";
    const canonical = publicPath && !hasOwnIndexing && loaderData
      ? canonicalHead(new URL(publicPath, loaderData.origin).href)
      : undefined;
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { name: "google-site-verification", content: "vCc0IZGfstu60HVbm-3WlvfohBC45YeIN4jQ0kwK5ZY" },
        { title: "VELOURA — Natural Tunisian Skincare" },
        { name: "description", content: "Handmade natural soaps, bath salts, face and body care from Tunisia. Free delivery." },
        { property: "og:title", content: "VELOURA — Natural Tunisian Skincare" },
        { property: "og:description", content: "Handmade natural soaps, bath salts, face and body care from Tunisia." },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "VELOURA" },
        ...socialMeta(),
        ...(canonical?.meta ?? []),
        ...(!publicPath && !hasOwnIndexing ? [noIndex] : []),
      ],
      links: [
        {
          rel: "stylesheet",
          href: appCss,
        },
        { rel: "icon", href: "/favicon.png", type: "image/png" },
        ...(canonical?.links ?? []),
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
        { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Jost:wght@300;400;500&display=swap" },
      ],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const loaderData = Route.useLoaderData() as { locale?: Locale } | undefined;
  const locale = loaderData?.locale ?? "en";
  return (
    <html lang={locale} dir={localeDirection(locale)} data-locale={locale}>
      <head>
        <HeadContent />
      </head>
      <body>
        <I18nProvider initialLocale={locale}>{children}</I18nProvider>
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { catalog } = Route.useLoaderData();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isAdmin = pathname.startsWith("/admin");

  return (
    <QueryClientProvider client={queryClient}>
      <CatalogProvider value={catalog}>
        <CartProvider>
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          {isAdmin ? (
            <Outlet />
          ) : (
            <>
              <Header />
              <main>
                <Outlet />
              </main>
              <Footer />
            </>
          )}
          <Toaster />
        </CartProvider>
      </CatalogProvider>
    </QueryClientProvider>
  );
}
