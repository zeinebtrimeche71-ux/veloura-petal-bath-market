import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

import { readLocale } from "@/server/locale";
import { siteOrigin } from "@/server/seo";

export const getStorefrontContextFn = createServerFn({ method: "GET" }).handler(() => ({
  locale: readLocale(),
  origin: siteOrigin(getRequest().url),
}));
