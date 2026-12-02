export const publicPagePaths = [
  "/",
  "/shop",
  "/about",
  "/benefits",
  "/contact",
  "/faq",
  "/ingredients",
  "/journal",
  "/reviews",
] as const;

export const productPath = (slug: string) => `/product/${encodeURIComponent(slug)}`;
export const shopCategoryPath = (slug: string) =>
  `/shop?${new URLSearchParams({ category: slug })}`;

export const noIndex = { name: "robots", content: "noindex" };

export function webUrl(value: string, origin?: string): string | undefined {
  if (!value.trim()) return undefined;
  try {
    const url = new URL(value, origin);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    return undefined;
  }
  return undefined;
}

export function canonicalHead(url: string) {
  return {
    links: [{ rel: "canonical", href: url }],
    meta: [{ property: "og:url", content: url }],
  };
}

export function socialMeta(image?: string) {
  return image
    ? [
        { property: "og:image", content: image },
        { name: "twitter:image", content: image },
        { name: "twitter:card", content: "summary_large_image" },
      ]
    : [{ name: "twitter:card", content: "summary" }];
}

export const seo = (title: string, description: string, type?: string) =>
  seoExact(`${title} | VELOURA`, description, type);

/** Category records may already include the brand in their saved SEO title. */
export const seoExact = (title: string, description: string, type = "website") => ({
  meta: [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: type },
  ],
});
