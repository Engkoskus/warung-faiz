import { getReportData } from "@/lib/data/admin";
import {
  PAYMENT_METHOD_LABEL,
  PAYMENT_RECORD_STATUS_LABEL,
} from "@/lib/constants";
import { formatDate, formatIDR, formatNumber } from "@/lib/utils";
import type { PaymentMethod } from "@/lib/types";
import { Banner, PageHeader, StatusBadge } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Laporan" };

function isoDate(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] ?? "" : v ?? "");
  const now = new Date();
  const defaultFrom = isoDate(new Date(now.getFullYear(), now.getMonth(), 1));
  const defaultTo = isoDate(now);
  const from = one(search.dari) || defaultFrom;
  const to = one(search.sampai) || defaultTo;
  const error = one(search.error);
  const ok = one(search.ok);

  const data = await getReportData(from, to).catch((err: unknown) => {
    return { error: err instanceof Error ? err.message : "Gagal memuat laporan." };
  });

  if ("error" in data) {
    return (
      <div>
        <PageHeader title="Laporan" />
        <Banner error={data.error} />
      </div>
    );
  }

  const maxDaily = Math.max(1, ...data.daily.map((day) => day.revenue));

  return (
    <div>
      <PageHeader
        title="Laporan"
        description={`Periode ${formatDate(data.from)} – ${formatDate(data.to)}`}
      />
      <Banner ok={ok} error={error} />

      <form action="/admin/laporan" method="get" className="admin-card mb-4 flex flex-wrap items-end gap-2 p-3">
        <div>
          <label className="admin-label" htmlFor="report-from">Dari</label>
          <input id="report-from" type="date" name="dari" defaultValue={from} className="admin-input" />
        </div>
        <div>
          <label className="admin-label" htmlFor="report-to">Sampai</label>
          <input id="report-to" type="date" name="sampai" defaultValue={to} className="admin-input" />
        </div>
        <button type="submit" className="btn btn-primary btn-sm">Terapkan</button>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Pendapatan pesanan", formatIDR(data.orderValue), `${data.orderCount} pesanan, ${data.canceledCount} dibatalkan`],
          ["Pendapatan produk", formatIDR(data.productRevenue), `HPP ${formatIDR(data.cogs)}`],
          ["Laba kotor", formatIDR(data.grossProfit), "Pendapatan produk − HPP"],
          ["Pembayaran terverifikasi", formatIDR(data.verifiedPayments), `Sisa tagihan ${formatIDR(data.outstanding)}`],
        ].map(([label, value, sub]) => (
          <div key={label} className="admin-card p-4">
            <p className="text-[0.68rem] font-bold uppercase tracking-wide text-ink-400">{label}</p>
            <p className="mt-1.5 text-lg font-extrabold text-ink-950">{value}</p>
            <p className="mt-0.5 text-[0.62rem] text-ink-500">{sub}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className="admin-card p-4">
          <h2 className="text-sm font-extrabold text-ink-900">Per jenis produk</h2>
          <div className="mt-3 space-y-3">
            {data.byKind.map((entry) => (
              <div key={entry.kind} className="rounded-xl border border-ink-100 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-ink-800">
                    {entry.kind === "printing" ? "Percetakan" : "Camilan"}
                  </p>
                  <p className="text-xs font-bold text-brand-700">{formatIDR(entry.revenue)}</p>
                </div>
                <p className="mt-0.5 text-[0.65rem] text-ink-500">
                  {entry.orders} pesanan · {entry.items} item · laba {formatIDR(entry.revenue - entry.cogs)}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="admin-card p-4">
          <h2 className="text-sm font-extrabold text-ink-900">Rekap pembayaran</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Metode</th><th>Status</th><th>Jumlah</th><th>Nominal</th></tr></thead>
              <tbody>
                {data.paymentRecap.map((entry) => (
                  <tr key={`${entry.method}-${entry.status}`}>
                    <td>{PAYMENT_METHOD_LABEL[entry.method as PaymentMethod] ?? entry.method}</td>
                    <td>{PAYMENT_RECORD_STATUS_LABEL[entry.status as keyof typeof PAYMENT_RECORD_STATUS_LABEL] ?? entry.status}</td>
                    <td>{entry.count}</td>
                    <td className="font-semibold">{formatIDR(entry.amount)}</td>
                  </tr>
                ))}
                {data.paymentRecap.length === 0 && (
                  <tr><td colSpan={4} className="py-6 text-center text-xs text-ink-400">Belum ada pembayaran.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="admin-card mt-4 p-4">
        <h2 className="text-sm font-extrabold text-ink-900">Penjualan harian</h2>
        {data.daily.length === 0 ? (
          <p className="mt-3 text-xs text-ink-400">Belum ada penjualan pada periode ini.</p>
        ) : (
          <div className="mt-4 flex h-48 items-end gap-1.5 overflow-x-auto">
            {data.daily.map((day) => (
              <div key={day.date} className="group flex min-w-8 flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t bg-brand-400 transition group-hover:bg-brand-500"
                  style={{ height: `${Math.max(4, Math.round((day.revenue / maxDaily) * 150))}px` }}
                  title={`${day.date}: ${formatIDR(day.revenue)} (${day.orders} pesanan)`}
                />
                <span className="text-[0.55rem] text-ink-400">{day.date.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className="admin-card p-4">
          <h2 className="text-sm font-extrabold text-ink-900">Produk terlaris</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Produk</th><th>Qty</th><th>Pendapatan</th></tr></thead>
              <tbody>
                {data.topProducts.map((product) => (
                  <tr key={`${product.name}-${product.kind}`}>
                    <td className="font-semibold">{product.name}</td>
                    <td>{formatNumber(product.quantity)}</td>
                    <td className="font-semibold">{formatIDR(product.revenue)}</td>
                  </tr>
                ))}
                {data.topProducts.length === 0 && (
                  <tr><td colSpan={3} className="py-6 text-center text-xs text-ink-400">Belum ada data.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-card p-4">
          <h2 className="text-sm font-extrabold text-ink-900">Pesanan belum selesai</h2>
          <div className="mt-3 max-h-80 space-y-2 overflow-y-auto">
            {data.unfinished.slice(0, 20).map((order) => (
              <a key={order.id} href={`/admin/pesanan/${order.id}`} className="flex items-center justify-between gap-2 rounded-lg border border-ink-100 px-3 py-2 hover:border-brand-200">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-ink-800">{order.orderNumber}</p>
                  <p className="truncate text-[0.62rem] text-ink-400">{order.customerName} · {formatIDR(order.total)}</p>
                </div>
                <StatusBadge status={order.status} />
              </a>
            ))}
            {data.unfinished.length === 0 && <p className="text-xs text-ink-400">Semua pesanan selesai.</p>}
          </div>
        </section>
      </div>

      <section className="admin-card mt-4 p-4">
        <h2 className="text-sm font-extrabold text-ink-900">Nilai stok</h2>
        <p className="mt-0.5 text-[0.65rem] text-ink-500">
          Total nilai modal stok aktif:{" "}
          <strong className="text-ink-800">{formatIDR(data.stockRecap.reduce((sum, item) => sum + item.costValue, 0))}</strong>
        </p>
        <div className="mt-3 max-h-64 overflow-auto">
          <table className="data-table">
            <thead><tr><th>Produk</th><th>Varian</th><th>Stok</th><th>Nilai modal</th></tr></thead>
            <tbody>
              {data.stockRecap.map((item, index) => (
                <tr key={`${item.name}-${item.variant ?? "base"}-${index}`}>
                  <td className="font-semibold">{item.name}</td>
                  <td>{item.variant ?? "—"}</td>
                  <td>{item.stock} {item.unit}</td>
                  <td>{formatIDR(item.costValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
