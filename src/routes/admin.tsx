import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { AdminShell } from "@/components/admin/AdminShell";
import { adminSessionFn } from "@/functions/admin";
import { translate } from "@/i18n/translate";
import type { Locale } from "@/i18n/types";

export const Route = createFileRoute("/admin")({
  beforeLoad: async ({ location }) => {
    const session = await adminSessionFn();
    if (!session) {
      throw redirect({ to: "/admin/login", search: { redirect: location.href } });
    }
    return { adminEmail: session.email };
  },
  head: ({ matches }) => {
    const locale = (matches[0]?.loaderData as { locale?: Locale } | undefined)?.locale ?? "en";
    return {
      meta: [
        { title: `${translate(locale, "Atelier admin")} | VELOURA` },
        { name: "robots", content: "noindex, nofollow" },
      ],
    };
  },
  component: AdminLayout,
});

function AdminLayout() {
  const { adminEmail } = Route.useRouteContext();
  return (
    <AdminShell email={adminEmail}>
      <Outlet />
    </AdminShell>
  );
}
