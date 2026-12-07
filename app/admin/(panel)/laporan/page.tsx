import { getCustomerChannelReports, getReportData } from "@/lib/data/admin";
import Link from "next/link";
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
  const todayStart = new Date(`${defaultTo}T00:00:00+07:00`);
  const weekday = new Date(`${defaultTo}T12:00:00+07:00`).getDay();
  const weekStart = isoDate(new Date(todayStart.getTime() - ((weekday + 6) % 7) * 86_400_000));
  const monthStart = `${defaultTo.slice(0, 7)}-01`;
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

  const channelReports = await getCustomerChannelReports(data.from, data.to);
  const maxDaily = Math.max(1, ...data.daily.map((day) => day.revenue));

  return (
    <div>
      <PageHeader
        title="Laporan"
        description={`Periode ${formatDate(data.from)} – ${formatDate(data.to)}`}
      />
      <Banner ok={ok} error={error} />

      <form action="/admin/laporan" method="get" className="admin-card mb-4 grid w-full max-w-full gap-2 p-3 sm:flex sm:flex-wrap sm:items-end">
        <div className="w-full sm:w-auto">
          <label className="admin-label" htmlFor="report-from">Dari</label>
          <input id="report-from" type="date" name="dari" defaultValue={from} className="admin-input" />
        </div>
        <div className="w-full sm:w-auto">
          <label className="admin-label" htmlFor="report-to">Sampai</label>
          <input id="report-to" type="date" name="sampai" defaultValue={to} className="admin-input" />
        </div>
        <button type="submit" className="btn btn-primary btn-sm">Terapkan</button>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Link className="btn btn-outline btn-sm" href={`/admin/laporan?dari=${defaultTo}&sampai=${defaultTo}`}>Hari ini</Link>
          <Link className="btn btn-outline btn-sm" href={`/admin/laporan?dari=${weekStart}&sampai=${defaultTo}`}>Minggu ini</Link>
          <Link className="btn btn-outline btn-sm" href={`/admin/laporan?dari=${monthStart}&sampai=${defaultTo}`}>Bulan ini</Link>
        </div>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Pendapatan pesanan", formatIDR(data.orderValue), `${data.orderCount} pesanan, ${data.canceledCount} dibatalkan`],
          ["Pendapatan produk", formatIDR(data.productRevenue), data.profitAvailable ? `HPP ${formatIDR(data.cogs)}` : "HPP belum lengkap"],
          ["Laba kotor", data.profitAvailable ? formatIDR(data.grossProfit ?? 0) : "Belum tersedia", data.profitAvailable ? "Pendapatan produk − HPP tercatat" : "Biaya produksi belum tersedia untuk semua item"],
          ["Pembayaran terverifikasi", formatIDR(data.verifiedPayments), `Sisa tagihan ${formatIDR(data.outstanding)}`],
        ].map(([label, value, sub]) => (
          <div key={label} className="admin-card p-4">
            <p className="text-[0.68rem] font-bold uppercase tracking-wide text-ink-400">{label}</p>
            <p className="mt-1.5 text-lg font-extrabold text-ink-950">{value}</p>
            <p className="mt-0.5 text-[0.62rem] text-ink-500">{sub}</p>
          </div>
        ))}
      </div>

      <section className="mt-4">
        <h2 className="mb-2 text-sm font-extrabold text-ink-900">Laporan kanal pelanggan</h2>
        <div className="grid gap-3 xl:grid-cols-2">
          {channelReports.map((entry) => (
            <article key={entry.segment} className="admin-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-ink-950">
                    {entry.segment === "teacher" ? "Pesanan Guru" : "Pesanan Siswa"}
                  </h3>
                  <p className="mt-1 text-xs text-ink-500">
                    {entry.orderCount} pesanan · {formatNumber(entry.pagesPrinted)} halaman cetak
                  </p>
                </div>
                <p className="text-sm font-extrabold text-brand-700">{formatIDR(entry.revenue)}</p>
              </div>
              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                <p className="rounded-lg bg-ink-50 p-2">Pelanggan berulang: <strong>{entry.repeatCustomers}</strong></p>
                <p className="rounded-lg bg-ink-50 p-2">Layanan terbanyak: <strong>{entry.topService?.name ?? "—"}</strong></p>
                <p className="rounded-lg bg-ink-50 p-2">Sekolah terbanyak: <strong>{entry.topSchool?.name ?? "—"}</strong></p>
              </div>
              <p className="mt-2 text-[0.65rem] text-ink-400">
                Omzet saja; keuntungan tidak ditampilkan tanpa data biaya produksi yang lengkap. Pelanggan berulang dihitung dari identitas yang tertaut ke nomor WhatsApp atau profil mitra.
              </p>
            </article>
          ))}
        </div>
      </section>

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
                  {entry.orders} pesanan · {entry.items} item · laba {entry.unknownCostItems > 0 ? "belum tersedia (HPP belum lengkap)" : formatIDR(entry.revenue - entry.cogs)}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="admin-card p-4">
          <h2 className="text-sm font-extrabold text-ink-900">Rekap pembayaran</h2>
          <div className="admin-mobile-list mt-3 md:hidden">
            {data.paymentRecap.map((entry) => (
              <div key={`${entry.method}-${entry.status}`} className="rounded-xl border border-ink-100 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-ink-900">
                    {PAYMENT_METHOD_LABEL[entry.method as PaymentMethod] ?? entry.method}
                  </p>
                  <span className="chip chip-navy">
                    {PAYMENT_RECORD_STATUS_LABEL[entry.status as keyof typeof PAYMENT_RECORD_STATUS_LABEL] ?? entry.status}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-ink-600">
                  <span>{entry.count} transaksi</span>
                  <span className="font-extrabold text-ink-900">{formatIDR(entry.amount)}</span>
                </div>
              </div>
            ))}
            {data.paymentRecap.length === 0 && (
              <p className="py-4 text-center text-xs text-ink-400">Belum ada pembayaran.</p>
            )}
          </div>
          <div className="admin-table-desktop mt-3 w-full max-w-full overflow-x-auto">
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
          <div className="admin-mobile-list mt-3 md:hidden">
            {data.topProducts.map((product) => (
              <div key={`${product.name}-${product.kind}`} className="rounded-xl border border-ink-100 p-3 text-xs">
                <p className="font-bold text-ink-900">{product.name}</p>
                <div className="mt-2 flex items-center justify-between gap-2 text-ink-600">
                  <span>Qty: <strong className="text-ink-800">{formatNumber(product.quantity)}</strong></span>
                  <span className="font-extrabold text-ink-900">{formatIDR(product.revenue)}</span>
                </div>
              </div>
            ))}
            {data.topProducts.length === 0 && (
              <p className="py-4 text-center text-xs text-ink-400">Belum ada data.</p>
            )}
          </div>
          <div className="admin-table-desktop mt-3 w-full max-w-full overflow-x-auto">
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
        <div className="admin-mobile-list mt-3 max-h-80 overflow-y-auto md:hidden">
          {data.stockRecap.map((item, index) => (
            <div key={`${item.name}-${item.variant ?? "base"}-${index}`} className="rounded-xl border border-ink-100 p-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink-900">{item.name}</p>
                  <p className="text-[0.65rem] text-ink-500">{item.variant ?? "Tanpa varian"}</p>
                </div>
                <span className="chip chip-navy shrink-0">{item.stock} {item.unit}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-ink-600">
                <span>Nilai modal</span>
                <span className="font-extrabold text-ink-900">{formatIDR(item.costValue)}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="admin-table-desktop mt-3 max-h-64 w-full max-w-full overflow-auto">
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
