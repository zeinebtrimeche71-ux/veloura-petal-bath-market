export const seo = (title: string, description: string) => ({
  meta: [
    { title: `${title} | VELOURA` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | VELOURA` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});

/** Category records may already include the brand in their saved SEO title. */
export const seoExact = (title: string, description: string) => ({
  meta: [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
