import { ORDER_STATUS_LABEL } from "@/lib/constants";
import type { OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  const label = ORDER_STATUS_LABEL[status as OrderStatus] ?? status;
  const tone =
    status === "DIBATALKAN"
      ? "bg-red-50 text-red-700"
      : ["SELESAI", "SELESAI_DITERIMA", "SIAP_DIAMBIL"].includes(status)
        ? "bg-emerald-50 text-emerald-700"
        : ["MENUNGGU_KONFIRMASI", "MENUNGGU_FILE", "MENUNGGU_PEMBAYARAN", "MENUNGGU_PERSETUJUAN_DESAIN"].includes(status)
          ? "bg-amber-50 text-amber-700"
          : "bg-brand-50 text-brand-700";
  return (
    <span className={cn("inline-flex max-w-full rounded-full px-2 py-0.5 text-center text-[0.65rem] font-bold leading-snug", tone)}>
      {label}
    </span>
  );
}

export function Banner({
  ok,
  error,
}: {
  ok?: string;
  error?: string;
}) {
  if (!ok && !error) return null;
  return (
    <div
      className={cn(
        "mb-4 rounded-xl border px-3 py-2.5 text-xs font-semibold",
        error
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-800"
      )}
    >
      {error ?? ok}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex max-w-full flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 max-w-full">
        <h1 className="text-xl font-extrabold text-ink-950 sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-xs text-ink-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}
