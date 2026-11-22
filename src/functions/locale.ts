import { createServerFn } from "@tanstack/react-start";

import { readLocale } from "@/server/locale";

/** Lets the SSR shell render the correct lang/dir attributes on first paint. */
export const getLocaleFn = createServerFn({ method: "GET" }).handler(async () => readLocale());
