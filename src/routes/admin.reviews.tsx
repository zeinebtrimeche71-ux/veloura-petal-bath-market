import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, MessageSquareQuote, Star, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { T, useI18n } from "@/i18n/I18nProvider";
import { adminReviewsQuery } from "@/lib/admin-queries";
import {
  Badge,
  EmptyState,
  PageHeader,
  Panel,
  TableSkeleton,
} from "@/components/admin/ui";
import { adminSetReviewStatusFn } from "@/functions/admin";
import type { Review } from "@/lib/catalog-types";

export const Route = createFileRoute("/admin/reviews")({
  component: AdminReviews,
});

const TABS = ["all", "pending", "approved", "rejected"] as const;
type Tab = (typeof TABS)[number];

const TAB_LABELS: Record<Tab, string> = {
  all: "All",
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};

function AdminReviews() {
  const { t, formatDate } = useI18n();
  const [tab, setTab] = useState<Tab>("all");
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery(adminReviewsQuery(tab));

  const moderate = useMutation({
    mutationFn: (input: { id: string; status: Review["status"] }) =>
      adminSetReviewStatusFn({ data: input }),
    onSuccess: async (result, input) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(t(input.status === "approved" ? "Review published" : "Review updated"));
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await queryClient.invalidateQueries({ queryKey: ["storefront"] });
    },
  });

  const pending = data?.filter((review) => review.status === "pending").length ?? 0;

  return (
    <>
      <PageHeader
        eyebrow={t("Content")}
        title={t("Reviews")}
        description={t("Kind words, checked before they reach the shop. Publishing updates the product rating.")}
        actions={
          <Badge tone={pending ? "warning" : "success"}>
            {t("{count} awaiting moderation", { count: pending })}
          </Badge>
        }
      />

      <Panel bodyClassName="p-0">
        <div className="flex flex-wrap items-center gap-2 p-4 border-b border-border/70">
          {TABS.map((value) => (
            <button
              key={value}
              onClick={() => setTab(value)}
              className={`rounded-full px-3 py-1 text-xs capitalize transition-colors ${
                tab === value
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary/70 text-foreground/70 hover:bg-secondary"
              }`}
            >
              {t(TAB_LABELS[value])}
            </button>
          ))}
        </div>

        {isError ? (
          <EmptyState
            icon={MessageSquareQuote}
            title={t("Reviews could not be loaded")}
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
          <TableSkeleton rows={6} cols={3} />
        ) : !data?.length ? (
          <EmptyState
            icon={MessageSquareQuote}
            title={t("Nothing to moderate")}
            description={t("New reviews from product pages will appear here for approval.")}
          />
        ) : (
          <ul className="divide-y divide-border/60">
            {data.map((review) => (
              <li key={review.id} className="px-5 py-4 flex flex-col md:flex-row gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="flex text-accent"
                      aria-label={t("{rating} out of 5", { rating: review.rating })}
                    >
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star
                          key={index}
                          className={`size-3.5 ${index < review.rating ? "fill-accent" : "text-muted"}`}
                        />
                      ))}
                    </span>
                    <span className="font-medium">{review.author}</span>
                    {review.city && (
                      <span className="text-xs text-muted-foreground">· {review.city}</span>
                    )}
                    <Badge
                      tone={
                        review.status === "approved"
                          ? "success"
                          : review.status === "rejected"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {t(
                        review.status === "approved"
                          ? "Approved"
                          : review.status === "rejected"
                            ? "Rejected"
                            : "Pending",
                      )}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    <T>on</T> <span className="text-primary">{review.productName}</span>
                  </p>
                  <blockquote className="mt-2 text-base">“{review.text}”</blockquote>
                  <p className="text-xs text-muted-foreground mt-2">
                    {formatDate(review.createdAt)}
                  </p>
                </div>
                <div className="flex md:flex-col gap-2 md:w-32 shrink-0">
                  {review.status !== "approved" && (
                    <button
                      onClick={() => moderate.mutate({ id: review.id, status: "approved" })}
                      disabled={moderate.isPending}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary text-primary-foreground h-9 px-3 text-xs disabled:opacity-60"
                    >
                      <Check className="size-3.5" /> <T>Approve</T>
                    </button>
                  )}
                  {review.status !== "rejected" && (
                    <button
                      onClick={() => moderate.mutate({ id: review.id, status: "rejected" })}
                      disabled={moderate.isPending}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border h-9 px-3 text-xs hover:border-destructive/50 hover:text-destructive disabled:opacity-60"
                    >
                      <X className="size-3.5" /> <T>Reject</T>
                    </button>
                  )}
                  {review.status === "rejected" && (
                    <button
                      onClick={() => moderate.mutate({ id: review.id, status: "pending" })}
                      disabled={moderate.isPending}
                      className="flex-1 rounded-xl border border-border h-9 px-3 text-xs"
                    >
                      <T>Reconsider</T>
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
