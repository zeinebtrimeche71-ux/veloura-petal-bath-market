import { createFileRoute } from "@tanstack/react-router";
import { Mail, MapPin, Phone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHero } from "@/components/PageHero";
import { T, useI18n } from "@/i18n/I18nProvider";
import { LOCALE_COOKIE, translate } from "@/i18n/translate";
import { isLocale, normalizeLocale } from "@/i18n/types";
import { useCatalog } from "@/lib/catalog";
import { seo } from "@/lib/seo";
import { contactFn } from "@/functions/storefront";

function headLocale(matches: Array<{ loaderData?: unknown }>) {
  if (typeof document !== "undefined") {
    const entry = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${LOCALE_COOKIE}=`));
    const value = entry?.slice(LOCALE_COOKIE.length + 1);
    if (isLocale(value)) return value;
  }
  const root = matches[0]?.loaderData as { locale?: string } | undefined;
  return normalizeLocale(root?.locale);
}

export const Route = createFileRoute("/contact")({
  head: ({ matches }) => {
    const locale = headLocale(matches);
    return seo(
      translate(locale, "Contact"),
      translate(locale, "Get in touch with VELOURA — questions, orders and collaborations."),
    );
  },
  component: Contact,
});

function Contact() {
  const { t } = useI18n();
  const { settings } = useCatalog();
  const [sending, setSending] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSending(true);
    try {
      const result = await contactFn({
        data: {
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          subject: String(data.get("subject") ?? t("Website enquiry")),
          body: String(data.get("body") ?? ""),
        },
      });
      if (!result.ok) {
        toast.error(t(result.error));
        return;
      }
      toast.success(t("Message sent — we'll reply soon!"));
      form.reset();
    } catch {
      toast.error(t("We couldn't send your message. Please try again."));
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow={t("Contact")}
        title={t("We'd love to hear from you")}
      />
      <div className="container-v py-16 grid md:grid-cols-[1fr_1.4fr] gap-10">
        <div className="space-y-5 text-lg">
          <p className="flex gap-3">
            <MapPin className="text-primary" /> <T>Tunis, Tunisia</T>
          </p>
          <p className="flex gap-3">
            <Phone className="text-primary" /> {settings.supportPhone}
          </p>
          <p className="flex gap-3">
            <Mail className="text-primary" /> {settings.supportEmail}
          </p>
          <p className="text-muted-foreground text-base">
            <T>
              We answer within one working day. For an order in progress, keep your order number
              handy.
            </T>
          </p>
        </div>
        <form onSubmit={submit} className="rounded-3xl bg-card border border-border p-8 grid gap-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <input
              required
              name="name"
              placeholder={t("Your name")}
              autoComplete="name"
              className="field"
            />
            <input
              required
              name="email"
              type="email"
              placeholder={t("Email")}
              autoComplete="email"
              className="field"
            />
          </div>
          <input name="subject" placeholder={t("Subject")} className="field" />
          <textarea required name="body" rows={6} placeholder={t("Message")} className="field" />
          <button className="btn-primary disabled:opacity-60" disabled={sending}>
            {sending ? t("Sending…") : t("Send message")}
          </button>
        </form>
      </div>
    </>
  );
}
