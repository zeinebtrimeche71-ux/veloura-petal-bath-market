import { publicPagePaths, productPath, shopCategoryPath, webUrl } from "@/lib/seo";
import { loadCatalog } from "./catalog-service";
import { readServerEnv } from "./env";

export function siteOrigin(requestUrl: string): string {
  const configured = readServerEnv("SITE_URL")?.trim();
  const url = configured ? webUrl(configured) : undefined;
  return new URL(url ?? requestUrl).origin;
}

export async function seoResponse(request: Request): Promise<Response | undefined> {
  if (request.method !== "GET" && request.method !== "HEAD") return;

  const { pathname } = new URL(request.url);
  if (pathname !== "/robots.txt" && pathname !== "/sitemap.xml") return;

  const origin = siteOrigin(request.url);
  if (pathname === "/robots.txt") {
    return new Response(
      request.method === "HEAD"
        ? null
        : `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`,
      { headers: { "content-type": "text/plain; charset=utf-8" } },
    );
  }

  const { categories, products } = await loadCatalog();
  const paths = new Set([
    ...publicPagePaths,
    ...categories.map((category) => shopCategoryPath(category.slug)),
    ...products.filter((product) => product.visible).map((product) => productPath(product.slug)),
  ]);
  const entries = [...paths].map((path) => {
    const url = new URL(path, origin).href.replaceAll("&", "&amp;");
    return `  <url><loc>${url}</loc></url>`;
  });

  return new Response(
    request.method === "HEAD"
      ? null
      : [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...entries,
          "</urlset>",
          "",
        ].join("\n"),
    { headers: { "content-type": "application/xml; charset=utf-8" } },
  );
}
