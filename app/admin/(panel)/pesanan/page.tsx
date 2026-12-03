import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { listOrders } from "@/lib/data/orders";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/constants";
import { formatDateTime, formatIDR } from "@/lib/utils";
import { Banner, PageHeader, StatusBadge } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pesanan" };

type RawSearch = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] ?? "" : v ?? "");

function pageHref(params: URLSearchParams, page: number): string {
  const next = new URLSearchParams(params);
  next.set("hal", String(page));
  return `/admin/pesanan?${next.toString()}`;
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<RawSearch>;
}) {
  const search = await searchParams;
  const q = one(search.q);
  const status = one(search.status);
  const type = one(search.type);
  const page = Math.max(1, Number(one(search.hal)) || 1);
  const ok = one(search.ok);
  const error = one(search.error);

  const result = await listOrders({
    search: q || undefined,
    status: status || undefined,
    type: type || undefined,
    page,
    limit: 20,
  });

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  if (type) params.set("type", type);

  return (
    <div>
      <PageHeader
        title="Pesanan"
        description={`${result.total} pesanan ditemukan.`}
      />
      <Banner ok={ok} error={error} />

      <form action="/admin/pesanan" method="get" className="admin-card mb-4 grid w-full max-w-full gap-2 p-3 sm:grid-cols-[1fr_180px_150px_auto]">
        <label className="relative min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input name="q" defaultValue={q} className="admin-input pl-9" placeholder="Cari nomor, nama, WhatsApp…" />
        </label>
        <select name="status" defaultValue={status} className="admin-input">
          <option value="">Semua status</option>
          {Object.entries(ORDER_STATUS_LABEL).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <select name="type" defaultValue={type} className="admin-input">
          <option value="">Semua jenis</option>
          <option value="printing">Percetakan</option>
          <option value="snack">Camilan</option>
          <option value="mixed">Campuran</option>
        </select>
        <button type="submit" className="btn btn-primary btn-sm">Filter</button>
      </form>

      <div className="admin-mobile-list mb-3 md:hidden">
        {result.orders.map((order) => (
          <article key={order.id} className="admin-card p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/pesanan/${order.id}`} className="font-extrabold text-brand-700 hover:underline">
                  {order.orderNumber}
                </Link>
                <span className="mt-0.5 block text-[0.62rem] text-ink-400">{formatDateTime(order.createdAt)}</span>
              </div>
              <StatusBadge status={order.status} />
            </div>
            <div className="mt-3 rounded-xl bg-ink-50 p-3 text-xs">
              <p className="font-semibold text-ink-800">{order.customerName}</p>
              <p className="break-words text-ink-500">{order.customerWhatsapp}</p>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-ink-50 p-2">
                <dt className="text-ink-500">Jenis</dt>
                <dd className="font-semibold text-ink-800">
                  {order.orderType === "printing" ? "Cetak" : order.orderType === "snack" ? "Camilan" : "Campuran"}
                </dd>
              </div>
              <div className="rounded-lg bg-ink-50 p-2">
                <dt className="text-ink-500">Bayar</dt>
                <dd className="font-semibold text-ink-800">
                  {PAYMENT_STATUS_LABEL[order.paymentStatus] ?? order.paymentStatus}
                </dd>
              </div>
              <div className="col-span-2 flex items-center justify-between gap-2 rounded-lg bg-ink-50 p-2">
                <dt className="text-ink-500">Total</dt>
                <dd className="font-extrabold text-ink-900">{formatIDR(order.total)}</dd>
              </div>
            </dl>
            <Link href={`/admin/pesanan/${order.id}`} className="btn btn-outline btn-sm mt-3 w-full">Detail</Link>
          </article>
        ))}
        {result.orders.length === 0 && (
          <div className="admin-card p-10 text-center text-xs text-ink-400">
            Tidak ada pesanan yang cocok.
          </div>
        )}
      </div>

      <div className="admin-card admin-table-desktop w-full max-w-full overflow-hidden">
        <div className="w-full max-w-full overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Pesanan</th>
                <th>Pelanggan</th>
                <th>Jenis</th>
                <th>Status</th>
                <th>Bayar</th>
                <th>Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {result.orders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <Link href={`/admin/pesanan/${order.id}`} className="font-bold text-brand-700 hover:underline">
                      {order.orderNumber}
                    </Link>
                    <span className="block text-[0.62rem] text-ink-400">{formatDateTime(order.createdAt)}</span>
                  </td>
                  <td>
                    <span className="font-semibold text-ink-800">{order.customerName}</span>
                    <span className="block text-[0.62rem] text-ink-400">{order.customerWhatsapp}</span>
                  </td>
                  <td>
                    <span className="chip chip-navy">
                      {order.orderType === "printing" ? "Cetak" : order.orderType === "snack" ? "Camilan" : "Campuran"}
                    </span>
                  </td>
                  <td><StatusBadge status={order.status} /></td>
                  <td>
                    <span className={`chip ${order.paymentStatus === "paid" ? "chip-green" : order.paymentStatus === "partial" ? "chip-amber" : "chip-red"}`}>
                      {PAYMENT_STATUS_LABEL[order.paymentStatus] ?? order.paymentStatus}
                    </span>
                  </td>
                  <td className="font-bold text-ink-900">{formatIDR(order.total)}</td>
                  <td className="text-right">
                    <Link href={`/admin/pesanan/${order.id}`} className="text-[0.65rem] font-bold text-brand-700 hover:underline">
                      Detail
                    </Link>
                  </td>
                </tr>
              ))}
              {result.orders.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-ink-400">
                    Tidak ada pesanan yang cocok.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {result.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-[0.68rem] text-ink-500">
            Halaman {result.page} dari {result.totalPages}
          </p>
          <div className="flex gap-2">
            {result.page > 1 && (
              <Link href={pageHref(params, result.page - 1)} className="btn btn-outline btn-sm">
                <ChevronLeft className="h-3.5 w-3.5" /> Sebelumnya
              </Link>
            )}
            {result.page < result.totalPages && (
              <Link href={pageHref(params, result.page + 1)} className="btn btn-outline btn-sm">
                Berikutnya <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
