import type { LucideIcon } from "lucide-react";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Minus,
  Search,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { formatTND } from "@/lib/products";
import {
  PAYMENT_STATUS_LABELS,
  type PaymentStatus,
} from "@/lib/catalog-types";
import { T, useI18n } from "@/i18n/I18nProvider";
import { Switch } from "@/components/ui/switch";

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
      <div>
        {eyebrow && (
          <p className="text-[0.7rem] uppercase tracking-[0.24em] text-primary/80 font-medium">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-3xl md:text-4xl leading-tight mt-1">{title}</h1>
        {description && <p className="text-muted-foreground mt-1.5 max-w-2xl">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card shadow-sm", className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 px-5 py-4 border-b border-border/70">
          <div>
            {title && <h2 className="font-display text-xl leading-tight">{title}</h2>}
            {description && <p className="text-sm text-muted-foreground mt-0.5">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Numbers                                                             */
/* ------------------------------------------------------------------ */

export function Money({ value, className }: { value: number; className?: string }) {
  return <span className={cn("tabular-nums", className)}>{formatTND(value)}</span>;
}

export function Delta({ value }: { value: number }) {
  const percent = Math.round(value * 1000) / 10;
  if (!Number.isFinite(percent) || percent === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Minus className="size-3" /> 0%
      </span>
    );
  }
  const positive = percent > 0;
  const Icon = positive ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs font-medium",
        positive ? "text-emerald-700" : "text-rose-600",
      )}
    >
      <Icon className="size-3.5" />
      {positive ? "+" : ""}
      {percent.toFixed(1)}%
    </span>
  );
}

export function Sparkline({
  values,
  className,
  tone = "primary",
}: {
  values: number[];
  className?: string;
  tone?: "primary" | "muted";
}) {
  if (!values.length) return null;
  const width = 120;
  const height = 34;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const points = values
    .map((value, index) => `${index * step},${height - ((value - min) / range) * height}`)
    .join(" ");
  const stroke = tone === "primary" ? "var(--color-primary)" : "var(--color-muted-foreground)";
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={cn("h-9 w-28", className)} aria-hidden>
      <polyline
        points={points}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.9"
      />
    </svg>
  );
}

export function StatCard({
  label,
  value,
  delta,
  hint,
  icon: Icon,
  sparkline,
}: {
  label: string;
  value: string;
  delta?: number;
  hint?: string;
  icon: LucideIcon;
  sparkline?: number[];
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <span className="grid size-9 place-items-center rounded-xl bg-secondary text-primary">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="font-display text-3xl mt-3 leading-none">{value}</p>
      <div className="flex items-end justify-between gap-3 mt-3">
        <div className="flex items-center gap-2">
          {delta !== undefined && <Delta value={delta} />}
          {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
        </div>
        {sparkline && <Sparkline values={sparkline} />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Badges                                                              */
/* ------------------------------------------------------------------ */

const TONES = {
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-secondary text-primary",
  success: "bg-emerald-100 text-emerald-800",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-rose-100 text-rose-700",
  info: "bg-sky-100 text-sky-800",
  violet: "bg-violet-100 text-violet-800",
} as const;

export type Tone = keyof typeof TONES;

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const { t } = useI18n();
  const tone: Tone = status === "paid" ? "success" : status === "refunded" ? "neutral" : "warning";
  return <Badge tone={tone}>{t(PAYMENT_STATUS_LABELS[status])}</Badge>;
}

export function StockBadge({ stock, threshold }: { stock: number; threshold: number }) {
  const { t } = useI18n();
  if (stock <= 0) return <Badge tone="danger"><T>Out of stock</T></Badge>;
  if (stock <= threshold)
    return <Badge tone="warning">{t("{count} left", { count: stock })}</Badge>;
  return <Badge tone="success">{t("{count} in stock", { count: stock })}</Badge>;
}

/* ------------------------------------------------------------------ */
/* States                                                              */
/* ------------------------------------------------------------------ */

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="text-center py-14 px-4">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-secondary text-primary">
        <Icon className="size-5" />
      </span>
      <h3 className="font-display text-2xl mt-4">{title}</h3>
      {description && <p className="text-muted-foreground mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="divide-y divide-border/60">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex items-center gap-4 px-5 py-4">
          {Array.from({ length: cols }).map((__, colIndex) => (
            <div
              key={colIndex}
              className="h-4 rounded bg-muted animate-pulse"
              style={{ width: colIndex === 0 ? "18%" : `${Math.max(10, 22 - colIndex * 2)}%` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Toolbar & pagination                                                */
/* ------------------------------------------------------------------ */

export function SearchField({
  value,
  onChange,
  placeholder = "Search…",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <label
      className={cn(
        "flex items-center gap-2 rounded-xl border border-input bg-background px-3 h-9 min-w-0",
        className,
      )}
    >
      <Search className="size-4 text-muted-foreground shrink-0" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder === "Search…" ? t("Search…") : placeholder}
        className="bg-transparent outline-none text-sm w-full min-w-0"
      />
    </label>
  );
}

export function Pagination({
  page,
  pageCount,
  total,
  pageSize,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) {
  const { t } = useI18n();
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-border/70 text-sm">
      <p className="text-muted-foreground">
        <T>Showing</T> <span className="text-foreground">{start}</span>–
        <span className="text-foreground">{end}</span> <T>of</T>{" "}
        <span className="text-foreground">{total}</span>
      </p>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex size-8 items-center justify-center rounded-lg border border-border disabled:opacity-40 hover:bg-secondary"
          aria-label={t("Previous page")}
        >
          <ChevronLeft className="size-4" />
        </button>
        <span className="px-2 text-muted-foreground">
          {page} / {pageCount}
        </span>
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          className="inline-flex size-8 items-center justify-center rounded-lg border border-border disabled:opacity-40 hover:bg-secondary"
          aria-label={t("Next page")}
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Form primitives                                                      */
/* ------------------------------------------------------------------ */

export function AdminField({
  label,
  required,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="block text-xs text-muted-foreground mb-1.5">
        {label} {required && <span className="text-destructive">*</span>}
      </span>
      {children}
    </label>
  );
}

export function ToggleRow({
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
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}
