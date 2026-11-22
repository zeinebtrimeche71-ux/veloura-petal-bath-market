import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  Check,
  Inbox,
  Mail,
  MailOpen,
  MessageSquare,
  Newspaper,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { T, useI18n } from "@/i18n/I18nProvider";
import { adminMessagesQuery, adminSubscribersQuery } from "@/lib/admin-queries";
import {
  Badge,
  EmptyState,
  PageHeader,
  Panel,
  TableSkeleton,
} from "@/components/admin/ui";
import {
  adminDeleteMessageFn,
  adminSetMessageStatusFn,
} from "@/functions/admin";
import type { Message } from "@/lib/catalog-types";

export const Route = createFileRoute("/admin/messages")({
  component: AdminMessages,
});

const TABS = ["all", "new", "read", "archived"] as const;
type Tab = (typeof TABS)[number];

const TAB_LABELS: Record<Tab, string> = {
  all: "All",
  new: "New",
  read: "Read",
  archived: "Archived",
};

function AdminMessages() {
  const { t, formatDate, formatDateOnly } = useI18n();
  const [tab, setTab] = useState<Tab>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery(adminMessagesQuery(tab));
  const subscribers = useQuery(adminSubscribersQuery);

  const updateStatus = useMutation({
    mutationFn: (input: { id: string; status: Message["status"] }) =>
      adminSetMessageStatusFn({ data: input }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(t("Message updated"));
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => adminDeleteMessageFn({ data: { id } }),
    onSuccess: async () => {
      toast.success(t("Message deleted"));
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });

  return (
    <>
      <PageHeader
        eyebrow={t("Content")}
        title={t("Messages")}
        description={t("Notes from customers and the VELOURA circle. Answer quickly, kindly, in that order.")}
      />

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr] items-start">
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
              icon={MessageSquare}
              title={t("Messages could not be loaded")}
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
              icon={Inbox}
              title={t("Inbox zero")}
              description={t("No messages in this view. New enquiries from the website land here.")}
              action={
                <Link to="/contact" className="rounded-xl border border-border px-4 py-2 text-sm">
                  <T>Open contact form</T>
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-border/60">
              {data.map((message) => {
                const open = expanded === message.id;
                return (
                  <li key={message.id} className="px-5 py-4">
                    <button
                      onClick={() => {
                        setExpanded(open ? null : message.id);
                        if (message.status === "new") {
                          updateStatus.mutate({ id: message.id, status: "read" });
                        }
                      }}
                      className="w-full text-left"
                    >
                      <div className="flex flex-wrap items-start gap-3">
                        <span
                          className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${
                            message.status === "new"
                              ? "bg-primary text-primary-foreground"
                              : "bg-secondary text-primary"
                          }`}
                        >
                          {message.status === "new" ? <Mail className="size-4" /> : <MailOpen className="size-4" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium">{message.name}</p>
                            <Badge tone={message.status === "new" ? "info" : "neutral"}>
                              {t(
                                message.status === "new"
                                  ? "New"
                                  : message.status === "read"
                                    ? "Read"
                                    : "Archived",
                              )}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(message.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">{message.email}</p>
                          <p className="mt-1.5 font-medium">{message.subject}</p>
                          <p className={`text-sm text-muted-foreground mt-1 ${open ? "" : "line-clamp-1"}`}>
                            {message.body}
                          </p>
                        </div>
                      </div>
                    </button>
                    {open && (
                      <div className="mt-4 pl-12 flex flex-wrap items-center gap-2 animate-rise">
                        <a
                          href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-primary text-primary-foreground h-8 px-3 text-xs"
                        >
                          <Mail className="size-3.5" /> <T>Reply by email</T>
                        </a>
                        {message.status !== "archived" && (
                          <button
                            onClick={() =>
                              updateStatus.mutate({ id: message.id, status: "archived" })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border h-8 px-3 text-xs hover:border-primary/40"
                          >
                            <Archive className="size-3.5" /> <T>Archive</T>
                          </button>
                        )}
                        {message.status !== "read" && (
                          <button
                            onClick={() => updateStatus.mutate({ id: message.id, status: "read" })}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border h-8 px-3 text-xs hover:border-primary/40"
                          >
                            <Check className="size-3.5" /> <T>Mark read</T>
                          </button>
                        )}
                        <button
                          onClick={() => remove.mutate(message.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border h-8 px-3 text-xs text-destructive hover:border-destructive/50 ml-auto"
                        >
                          <Trash2 className="size-3.5" /> <T>Delete</T>
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel
          title={t("Newsletter")}
          description={t("Everyone who asked for the VELOURA circle")}
          action={<Badge tone="primary">{subscribers.data?.length ?? 0}</Badge>}
          bodyClassName="p-0"
        >
          {!subscribers.data?.length ? (
            <EmptyState icon={Newspaper} title={t("No subscribers yet")} />
          ) : (
            <ul className="divide-y divide-border/60 max-h-[560px] overflow-y-auto">
              {subscribers.data.map((subscriber) => (
                <li key={subscriber.id} className="px-5 py-3 flex items-center gap-3">
                  <span className="size-8 rounded-full bg-secondary text-primary grid place-items-center text-xs">
                    {subscriber.email[0]?.toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm truncate">{subscriber.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {t(subscriber.source)} ·{" "}
                      {formatDateOnly(subscriber.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
