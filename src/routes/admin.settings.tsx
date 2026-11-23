import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Database,
  Download,
  Gift,
  Info,
  RotateCcw,
  Save,
  Settings2,
  Store,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { T, useI18n } from "@/i18n/I18nProvider";
import { adminSettingsQuery } from "@/lib/admin-queries";
import { useCatalog } from "@/lib/catalog";
import { Badge, PageHeader, Panel } from "@/components/admin/ui";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  adminExportFn,
  adminResetFn,
  adminUpdateSettingsFn,
} from "@/functions/admin";
import type { StoreSettings } from "@/lib/catalog-types";

export const Route = createFileRoute("/admin/settings")({
  component: AdminSettings,
});

function AdminSettings() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { settings: liveSettings, products } = useCatalog();
  const { data, isLoading } = useQuery(adminSettingsQuery);
  const [form, setForm] = useState<StoreSettings | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const save = useMutation({
    mutationFn: () => adminUpdateSettingsFn({ data: form ?? {} }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(t("Settings saved — the storefront is up to date"));
      await queryClient.invalidateQueries();
    },
    onError: () => toast.error(t("We couldn't save the settings.")),
  });

  const exportData = useMutation({
    mutationFn: () => adminExportFn(),
    onSuccess: (result) => {
      const blob = new Blob([result.json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = result.filename;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success(t("Backup downloaded"));
    },
    onError: () => toast.error(t("We couldn't export the data.")),
  });

  const reset = useMutation({
    mutationFn: () => adminResetFn(),
    onSuccess: async () => {
      setConfirmReset(false);
      toast.success(t("Demo data restored"));
      await queryClient.invalidateQueries();
    },
    onError: () => toast.error(t("We couldn't reset the data.")),
  });

  if (isLoading || !form || !data) {
    return (
      <>
        <PageHeader eyebrow={t("System")} title={t("Settings")} />
        <div className="h-96 rounded-2xl bg-muted animate-pulse" />
      </>
    );
  }

  const set = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) =>
    setForm((current) => (current ? { ...current, [key]: value } : current));

  const dirty = JSON.stringify(form) !== JSON.stringify(data);

  return (
    <>
      <PageHeader
        eyebrow={t("System")}
        title={t("Settings")}
        description={t("Business rules, storefront messaging and data controls. Every change is validated on the server.")}
        actions={
          <button
            onClick={() => save.mutate()}
            disabled={save.isPending || !dirty}
            className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground h-9 px-4 text-sm hover:bg-primary/90 disabled:opacity-50"
          >
            <Save className="size-4" /> {save.isPending ? t("Saving…") : t("Save changes")}
          </button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr] items-start">
        <div className="space-y-4">
          <Panel title={t("Business rules")} description={t("The maths behind the storefront totals")}>
            <div className="grid gap-5 sm:grid-cols-2">
              <NumberField
                label={t("Add-on discount rate (%)")}
                hint={t("Applied to promo-eligible items when the add-on is in the cart")}
                value={Math.round(form.promoRate * 1000) / 10}
                onChange={(value) => set("promoRate", Math.min(0.9, Math.max(0, value / 100)))}
                step="0.5"
                suffix="%"
              />
              <NumberField
                label={t("Delivery fee (TND)")}
                hint={t("Ignored while free delivery is on")}
                value={form.deliveryFee}
                onChange={(value) => set("deliveryFee", value)}
                step="0.001"
              />
              <label className="block">
                <span className="block text-xs text-muted-foreground mb-1.5">
                  {t("Promo unlock product")}
                </span>
                <select
                  value={form.addOnSlug}
                  onChange={(event) => set("addOnSlug", event.target.value)}
                  className="admin-input"
                >
                  <option value="">{t("None — promo paused")}</option>
                  {products.map((product) => (
                    <option key={product.slug} value={product.slug}>
                      {product.name} · {product.slug}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground mt-1.5">
                  {t("Currently used by the cart and the server order validator.")}
                </p>
              </label>
              <NumberField
                label={t("Low-stock threshold")}
                hint={t("Used on the dashboard when a product has no own threshold")}
                value={form.lowStockThreshold}
                onChange={(value) => set("lowStockThreshold", Math.round(value))}
                step="1"
              />
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <ToggleRow
                label={t("Free delivery")}
                description={t("Delivery always costs 0 TND")}
                checked={form.freeDelivery}
                onChange={(value) => set("freeDelivery", value)}
              />
              <ToggleRow
                label={t("Store open")}
                description={t("Turn off to pause all new checkouts")}
                checked={form.storeOpen}
                onChange={(value) => set("storeOpen", value)}
              />
            </div>
          </Panel>

          <Panel title={t("Storefront messaging")} description={t("Shown in the header, contact page and emails")}>
            <div className="space-y-4">
              <label className="block">
                <span className="block text-xs text-muted-foreground mb-1.5">
                  {t("Announcement bar")}
                </span>
                <input
                  value={form.announcement}
                  onChange={(event) => set("announcement", event.target.value)}
                  className="admin-input"
                />
              </label>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-xs text-muted-foreground mb-1.5">
                    {t("Support email")}
                  </span>
                  <input
                    type="email"
                    value={form.supportEmail}
                    onChange={(event) => set("supportEmail", event.target.value)}
                    className="admin-input"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs text-muted-foreground mb-1.5">
                    {t("Support phone")}
                  </span>
                  <input
                    value={form.supportPhone}
                    onChange={(event) => set("supportPhone", event.target.value)}
                    className="admin-input"
                  />
                </label>
              </div>
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel
            title={t("Live rule preview")}
            description={t("Your cart reads {currency} prices from these settings.", {
              currency: liveSettings.currency,
            })}
          >
            <ul className="space-y-3 text-sm">
              <li className="flex items-center justify-between">
                <span className="text-muted-foreground inline-flex items-center gap-1.5">
                  <Gift className="size-4" /> {t("Add-on discount")}
                </span>
                <Badge tone="primary">{Math.round(liveSettings.promoRate * 100)}%</Badge>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-muted-foreground">{t("Free delivery")}</span>
                <Badge tone={liveSettings.freeDelivery ? "success" : "neutral"}>
                  {t(liveSettings.freeDelivery ? "On" : "Fee applies")}
                </Badge>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-muted-foreground">{t("Store status")}</span>
                <Badge tone={liveSettings.storeOpen ? "success" : "danger"}>
                  {t(liveSettings.storeOpen ? "Open" : "Paused")}
                </Badge>
              </li>
            </ul>
            <p className="flex gap-2 text-xs text-muted-foreground mt-4 pt-3 border-t border-border/70">
              <Info className="size-4 shrink-0" />
              {t("Preview reflects the last saved values. Save changes to publish the new rules.")}
            </p>
          </Panel>

          <Panel
            title={t("Data & backup")}
            description={t("This deployment uses a pluggable in-memory store with optional file snapshots.")}
          >
            <div className="space-y-3">
              <div className="rounded-xl border border-border p-4">
                <p className="font-medium flex items-center gap-2 text-sm">
                  <Database className="size-4 text-primary" /> <T>Export everything</T>
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("Download orders, products, customers (credentials redacted), messages and reviews as JSON.")}
                </p>
                <button
                  onClick={() => exportData.mutate()}
                  disabled={exportData.isPending}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl border border-border h-9 px-3 text-sm hover:border-primary/40 disabled:opacity-60"
                >
                  <Download className="size-4" />{" "}
                  {exportData.isPending ? t("Preparing…") : t("Download backup")}
                </button>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                <p className="font-medium flex items-center gap-2 text-sm text-rose-900">
                  <AlertTriangle className="size-4" /> <T>Reset demo data</T>
                </p>
                <p className="text-xs text-rose-800/80 mt-1">
                  {t("Replaces the catalogue and all activity with the original seeded demo. Real orders placed in this workspace will be lost.")}
                </p>
                <button
                  onClick={() => setConfirmReset(true)}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-destructive text-destructive-foreground h-9 px-3 text-sm disabled:opacity-60"
                >
                  <RotateCcw className="size-4" /> <T>Reset workspace</T>
                </button>
              </div>
            </div>
          </Panel>

          <Panel title={t("Deployment notes")} description={t("What to set before going live")}>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <Store className="size-4 mt-0.5 shrink-0 text-primary" />
                <T>Set</T> <code className="font-mono text-foreground">SUPABASE_URL</code>,{" "}
                <code className="font-mono text-foreground">SUPABASE_SERVICE_ROLE_KEY</code> <T>and</T>{" "}
                <code className="font-mono text-foreground">SESSION_SECRET</code>{" "}
                <T>in the environment.</T>
              </li>
              <li className="flex items-start gap-2">
                <Settings2 className="size-4 mt-0.5 shrink-0 text-primary" />
                <T>Swap the store adapter in</T>{" "}
                <code className="font-mono text-foreground">src/server/store.ts</code>{" "}
                <T>for Postgres/Prisma when a database is connected; services stay unchanged.</T>
              </li>
              <li className="flex items-start gap-2">
                <Info className="size-4 mt-0.5 shrink-0 text-primary" />
                <T>Set</T> <code className="font-mono text-foreground">NODE_ENV=production</code>{" "}
                <T>so session cookies are marked secure.</T>
              </li>
            </ul>
          </Panel>
        </div>
      </div>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Reset the whole workspace?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("Every current order, customer account, message, review and product change will be replaced with the original demo data. This cannot be undone — export a backup first if you need it.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => reset.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {reset.isPending ? t("Resetting…") : t("Yes, reset everything")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function NumberField({
  label,
  hint,
  value,
  onChange,
  step,
  suffix,
}: {
  label: string;
  hint: string;
  value: number;
  onChange: (value: number) => void;
  step: string;
  suffix?: string;
}) {
  return (
    <label className="block">
      <span className="block text-xs text-muted-foreground mb-1.5">{label}</span>
      <span className="flex items-center rounded-xl border border-input bg-background px-3">
        <input
          type="number"
          min="0"
          step={step}
          value={value}
          onChange={(event) => {
            const parsed = Number(event.target.value);
            if (Number.isFinite(parsed)) onChange(parsed);
          }}
          className="bg-transparent outline-none h-10 w-full text-sm"
        />
        {suffix && <span className="text-sm text-muted-foreground">{suffix}</span>}
      </span>
      <span className="block text-xs text-muted-foreground mt-1.5">{hint}</span>
    </label>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-border p-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}
