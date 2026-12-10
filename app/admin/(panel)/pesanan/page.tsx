import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { listOrders } from "@/lib/data/orders";
import { ORDER_STATUS_LABEL } from "@/lib/constants";
import { formatDateTime, formatIDR } from "@/lib/utils";
import { Banner, PageHeader, StatusBadge } from "@/components/admin/ui";
import { PRODUCT_KIND_LABEL } from "@/lib/constants";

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
  const segment = one(search.segment);
  const school = one(search.school);
  const fromDate = one(search.dari);
  const toDate = one(search.sampai);
  const page = Math.max(1, Number(one(search.hal)) || 1);
  const ok = one(search.ok);
  const error = one(search.error);

  const result = await listOrders({
    search: q || undefined,
    status: status || undefined,
    type: type || undefined,
    segment: ["general", "teacher", "student"].includes(segment)
      ? segment as "general" | "teacher" | "student"
      : undefined,
    school: school || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    page,
    limit: 20,
  });

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  if (type) params.set("type", type);
  if (segment) params.set("segment", segment);
  if (school) params.set("school", school);
  if (fromDate) params.set("dari", fromDate);
  if (toDate) params.set("sampai", toDate);

  return (
    <div>
      <PageHeader
        title="Pesanan"
        description={`${result.total} pesanan ditemukan.`}
      />
      <Banner ok={ok} error={error} />

      <form action="/admin/pesanan" method="get" className="admin-card mb-4 grid gap-2 p-3 sm:grid-cols-2 xl:grid-cols-6">
        <label className="relative">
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
          <option value="digital_invitation">Undangan digital</option>
          <option value="mixed">Campuran</option>
        </select>
        <select name="segment" defaultValue={segment} className="admin-input">
          <option value="">Semua kanal</option>
          <option value="general">Umum</option>
          <option value="teacher">Mitra Guru</option>
          <option value="student">Siswa</option>
        </select>
        <input name="school" defaultValue={school} className="admin-input" placeholder="Sekolah" />
        <input type="date" name="dari" defaultValue={fromDate} className="admin-input" aria-label="Tanggal mulai" />
        <input type="date" name="sampai" defaultValue={toDate} className="admin-input" aria-label="Tanggal akhir" />
        <button type="submit" className="btn btn-primary btn-sm">Filter</button>
      </form>

      {/* Mobile: card list */}
      <div className="space-y-2 lg:hidden">
        {result.orders.length === 0 && (
          <div className="admin-card p-8 text-center text-xs text-ink-400">Tidak ada pesanan yang cocok.</div>
        )}
        {result.orders.map((order) => (
          <Link key={order.id} href={`/admin/pesanan/${order.id}`} className="admin-card flex items-center gap-3 p-3.5 transition active:bg-ink-50">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-brand-700 text-sm">{order.orderNumber}</span>
                <StatusBadge status={order.status} />
                <span className={`chip ${order.paymentStatus === "paid" ? "chip-green" : order.paymentStatus === "partial" ? "chip-amber" : "chip-red"}`}>
                  {order.paymentStatus === "paid" ? "Lunas" : order.paymentStatus === "partial" ? "Sebagian" : "Belum bayar"}
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-ink-800 truncate">{order.customerName}</p>
              <div className="mt-0.5 flex items-center gap-2 text-[0.65rem] text-ink-400">
                <span>{formatDateTime(order.createdAt)}</span>
                <span>·</span>
                <span>
                  {order.orderType === "mixed"
                    ? "Campuran"
                    : PRODUCT_KIND_LABEL[order.orderType]}
                </span>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-extrabold text-ink-900 text-sm">{formatIDR(order.total)}</p>
              <ChevronRight className="ml-auto mt-1 h-4 w-4 text-ink-300" />
            </div>
          </Link>
        ))}
      </div>

      {/* Desktop: tabel */}
      <div className="admin-card hidden overflow-hidden lg:block">
        <div className="overflow-x-auto">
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
                      {order.orderType === "mixed"
                        ? "Campuran"
                        : PRODUCT_KIND_LABEL[order.orderType]}
                    </span>
                  </td>
                  <td><StatusBadge status={order.status} /></td>
                  <td>
                    <span className={`chip ${order.paymentStatus === "paid" ? "chip-green" : order.paymentStatus === "partial" ? "chip-amber" : "chip-red"}`}>
                      {order.paymentStatus}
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
