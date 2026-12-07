import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  CircleDollarSign,
  Clock3,
  PackageX,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { getDashboardData } from "@/lib/data/admin";
import { ORDER_STATUS_LABEL } from "@/lib/constants";
import { formatDateTime, formatIDR, formatNumber } from "@/lib/utils";
import { PageHeader, StatusBadge } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboardPage() {
  const data = await getDashboardData();
  const maxRevenue = Math.max(1, ...data.dailySales.map((day) => day.revenue));
  const maxStatus = Math.max(1, ...data.statusCounts.map((s) => s.count));

  const cards = [
    {
      label: "Pendapatan bulan ini",
      value: formatIDR(data.monthRevenue),
      sub: `${data.monthOrders} pesanan`,
      icon: CircleDollarSign,
      tone: "bg-brand-50 text-brand-700",
    },
    {
      label: "Laba kotor bulan ini",
      value: data.monthProfit === null ? "Belum tersedia" : formatIDR(data.monthProfit),
      sub: data.monthProfit === null
        ? "Biaya produksi belum tercatat untuk semua pesanan."
        : "Pendapatan produk − HPP tercatat",
      icon: TrendingUp,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Pesanan menunggu",
      value: formatNumber(data.pendingOrders),
      sub: "Belum selesai/dibatalkan",
      icon: Clock3,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Belum dibayar",
      value: formatNumber(data.awaitingPayment),
      sub: "Perlu tindak lanjut",
      icon: Wallet,
      tone: "bg-red-50 text-red-700",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Ringkasan operasional WARUNG FAIZ."
        action={
          <Link href="/admin/pesanan" className="btn btn-primary btn-sm">
            Kelola pesanan <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="admin-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[0.68rem] font-bold uppercase tracking-wide text-ink-400">
                  {card.label}
                </p>
                <p className="mt-1.5 text-xl font-extrabold text-ink-950">{card.value}</p>
                <p className="mt-0.5 text-[0.65rem] text-ink-500">{card.sub}</p>
              </div>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.tone}`}>
                <card.icon className="h-4 w-4" />
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {[
          ["Pesanan hari ini", formatNumber(data.todayOrders), ShoppingBag, "/admin/pesanan"],
          ["Total pelanggan", formatNumber(data.totalCustomers), Users, "/admin/pelanggan"],
          ["Total produk", formatNumber(data.totalProducts), Boxes, "/admin/produk"],
        ].map(([label, value, Icon, href]) => {
          const CardIcon = Icon as typeof ShoppingBag;
          return (
            <Link key={String(label)} href={String(href)} className="admin-card flex items-center gap-3 p-4 transition hover:border-brand-200">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink-50 text-ink-600">
                <CardIcon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-wide text-ink-400">{String(label)}</p>
                <p className="text-lg font-extrabold text-ink-950">{String(value)}</p>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <section className="admin-card p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink-900">
              <BarChart3 className="h-4 w-4 text-brand-600" /> Penjualan 7 hari
            </h2>
            <Link href="/admin/laporan" className="text-[0.68rem] font-bold text-brand-700 hover:underline">
              Laporan lengkap
            </Link>
          </div>
          <div className="mt-5 flex h-44 items-end gap-2">
            {data.dailySales.map((day) => (
              <div key={day.date} className="group flex min-w-0 flex-1 flex-col items-center gap-1.5">
                <span className="text-[0.55rem] font-bold text-ink-400 opacity-0 transition group-hover:opacity-100">
                  {formatIDR(day.revenue)}
                </span>
                <div
                  className="w-full rounded-t-lg bg-brand-400 transition group-hover:bg-brand-500"
                  style={{ height: `${Math.max(4, Math.round((day.revenue / maxRevenue) * 140))}px` }}
                  title={`${day.date}: ${formatIDR(day.revenue)} (${day.orders} pesanan)`}
                />
                <span className="text-[0.58rem] font-semibold text-ink-500">
                  {day.date.slice(8)}/{day.date.slice(5, 7)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="admin-card p-4 sm:p-5">
          <h2 className="text-sm font-extrabold text-ink-900">Status aktif</h2>
          {data.statusCounts.length === 0 ? (
            <p className="mt-3 text-xs text-ink-400">Tidak ada pesanan aktif.</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {data.statusCounts.map((entry) => (
                <li key={entry.status}>
                  <div className="flex items-center justify-between text-[0.7rem]">
                    <span className="font-semibold text-ink-700">
                      {ORDER_STATUS_LABEL[entry.status as keyof typeof ORDER_STATUS_LABEL] ?? entry.status}
                    </span>
                    <span className="font-bold text-ink-900">{entry.count}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-50">
                    <div
                      className="h-full rounded-full bg-brand-500"
                      style={{ width: `${Math.max(4, Math.round((entry.count / maxStatus) * 100))}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <section className="admin-card w-full max-w-full overflow-hidden">
          <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
            <h2 className="text-sm font-extrabold text-ink-900">Pesanan terbaru</h2>
            <Link href="/admin/pesanan" className="text-[0.68rem] font-bold text-brand-700 hover:underline">
              Semua
            </Link>
          </div>
          <div className="admin-mobile-list p-3 md:hidden">
            {data.recentOrders.map((order) => (
              <Link
                key={order.id}
                href={`/admin/pesanan/${order.id}`}
                className="block rounded-xl border border-ink-100 bg-white p-3 transition hover:border-brand-200"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold text-brand-700">{order.orderNumber}</p>
                    <p className="text-[0.62rem] text-ink-400">{formatDateTime(order.createdAt)}</p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
                <div className="mt-2.5 flex flex-wrap items-end justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink-800">{order.customerName}</p>
                    <p className="break-words text-[0.65rem] text-ink-500">{order.customerWhatsapp}</p>
                  </div>
                  <p className="font-extrabold text-ink-900">{formatIDR(order.total)}</p>
                </div>
              </Link>
            ))}
            {data.recentOrders.length === 0 && (
              <p className="py-6 text-center text-xs text-ink-400">Belum ada pesanan.</p>
            )}
          </div>
          <div className="admin-table-desktop w-full max-w-full overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Pesanan</th>
                  <th>Pelanggan</th>
                  <th>Status</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link href={`/admin/pesanan/${order.id}`} className="font-bold text-brand-700 hover:underline">
                        {order.orderNumber}
                      </Link>
                      <span className="block text-[0.62rem] text-ink-400">
                        {formatDateTime(order.createdAt)}
                      </span>
                    </td>
                    <td>
                      <span className="font-semibold text-ink-800">{order.customerName}</span>
                      <span className="block text-[0.62rem] text-ink-400">{order.customerWhatsapp}</span>
                    </td>
                    <td><StatusBadge status={order.status} /></td>
                    <td className="font-bold text-ink-900">{formatIDR(order.total)}</td>
                  </tr>
                ))}
                {data.recentOrders.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-ink-400">
                      Belum ada pesanan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-card p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink-900">
              <PackageX className="h-4 w-4 text-red-500" /> Stok menipis
            </h2>
            <Link href="/admin/produk" className="text-[0.68rem] font-bold text-brand-700 hover:underline">
              Produk
            </Link>
          </div>
          {data.lowStock.length === 0 ? (
            <p className="mt-3 text-xs text-ink-400">Semua stok aman.</p>
          ) : (
            <ul className="mt-3 divide-y divide-ink-50">
              {data.lowStock.map((item) => (
                <li key={`${item.productId}-${item.variantId ?? "base"}`} className="flex items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-ink-800">{item.name}</p>
                    <p className="text-[0.62rem] text-ink-400">{item.variantName ?? "Tanpa varian"}</p>
                  </div>
                  <span className={`chip ${item.stock <= 0 ? "chip-red" : "chip-amber"}`}>
                    {item.stock} {item.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
