import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Mail, MapPin, Phone, Users } from "lucide-react";
import { useState } from "react";

import { T, useI18n } from "@/i18n/I18nProvider";
import { adminCustomersQuery } from "@/lib/admin-queries";
import { formatTND } from "@/lib/products";
import {
  Badge,
  EmptyState,
  PageHeader,
  Panel,
  SearchField,
  TableSkeleton,
} from "@/components/admin/ui";

export const Route = createFileRoute("/admin/customers")({
  component: AdminCustomers,
});

function AdminCustomers() {
  const { t, formatDateOnly } = useI18n();
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");
  const { data, isLoading, isError, refetch } = useQuery(adminCustomersQuery(query));

  const totalSpent = data?.reduce((sum, customer) => sum + customer.spent, 0) ?? 0;
  const repeat = data?.filter((customer) => customer.orders > 1).length ?? 0;

  return (
    <>
      <PageHeader
        eyebrow={t("Commerce")}
        title={t("Customers")}
        description={t("The people behind the parcels — lifetime value, visits and how to reach them.")}
      />

      <div className="grid gap-3 sm:grid-cols-3 mb-4">
        <Metric label={t("Customers")} value={String(data?.length ?? 0)} hint={t("with orders or accounts")} />
        <Metric label={t("Repeat buyers")} value={String(repeat)} hint={t("more than one order")} />
        <Metric label={t("Lifetime value")} value={formatTND(totalSpent)} hint={t("excluding cancelled orders")} />
      </div>

      <Panel bodyClassName="p-0">
        <div className="p-4 border-b border-border/70">
          <form
            className="flex items-center gap-2 max-w-xl"
            onSubmit={(event) => {
              event.preventDefault();
              setQuery(term.trim());
            }}
          >
            <SearchField value={term} onChange={setTerm} placeholder={t("Name, email, phone or city…")} />
            <button className="rounded-xl bg-primary text-primary-foreground h-9 px-3 text-sm shrink-0">
              <T>Search</T>
            </button>
          </form>
        </div>

        {isError ? (
          <EmptyState
            icon={Users}
            title={t("Customers could not be loaded")}
            action={
              <button
                onClick={() => refetch()}
                className="rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm"
              >
                <T>Try again</T>
              </button>
            }
          />
        ) : isLoading ? (
          <TableSkeleton rows={8} cols={6} />
        ) : !data?.length ? (
          <EmptyState
            icon={Users}
            title={t(query ? "No customers match that search" : "No customers yet")}
            description={t("Customers appear here as soon as the first order is placed.")}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[860px]">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground border-b border-border/70">
                  <th className="px-5 py-3 font-medium"><T>Customer</T></th>
                  <th className="px-5 py-3 font-medium"><T>Contact</T></th>
                  <th className="px-5 py-3 font-medium"><T>City</T></th>
                  <th className="px-5 py-3 font-medium text-center"><T>Orders</T></th>
                  <th className="px-5 py-3 font-medium text-right"><T>Lifetime spend</T></th>
                  <th className="px-5 py-3 font-medium"><T>Last order</T></th>
                  <th className="px-5 py-3 font-medium text-right"><T>Profile</T></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {data.map((customer) => (
                  <tr key={customer.email} className="hover:bg-secondary/40">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="size-9 shrink-0 rounded-full bg-secondary text-primary grid place-items-center text-xs font-medium">
                          {customer.name
                            .split(" ")
                            .slice(0, 2)
                            .map((part) => part[0] ?? "")
                            .join("")}
                        </span>
                        <div>
                          <p className="font-medium">{customer.name}</p>
                          <p className="text-xs text-muted-foreground">
                            <T>First order</T>{" "}
                            {formatDateOnly(customer.firstOrderAt)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <a
                        href={`mailto:${customer.email}`}
                        className="flex items-center gap-1.5 text-muted-foreground hover:text-primary"
                      >
                        <Mail className="size-3.5" /> {customer.email}
                      </a>
                      {customer.phone && (
                        <a
                          href={`tel:${customer.phone}`}
                          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary mt-0.5"
                        >
                          <Phone className="size-3" /> {customer.phone}
                        </a>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <MapPin className="size-3.5" /> {customer.city || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-center">
                      <Badge tone={customer.orders > 1 ? "primary" : "neutral"}>
                        {customer.orders}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right font-medium tabular-nums">
                      {formatTND(customer.spent)}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">
                      {formatDateOnly(customer.lastOrderAt)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        to="/admin/orders"
                        search={{ q: customer.email }}
                        className="inline-flex items-center gap-1 text-primary text-xs hover:underline"
                      >
                        <T>Orders</T> <ArrowUpRight className="size-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}

function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-display text-2xl mt-1">{value}</p>
      <p className="text-[0.7rem] text-muted-foreground mt-1">{hint}</p>
    </div>
  );
}
