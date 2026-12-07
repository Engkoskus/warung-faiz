import Link from "next/link";
import { listOrders } from "@/lib/data/orders";
import { formatDateTime, formatIDR } from "@/lib/utils";
import { PageHeader, StatusBadge } from "@/components/admin/ui";

export async function SegmentOrderList({
  segment,
}: {
  segment: "teacher" | "student";
}) {
  const result = await listOrders({ segment, limit: 100 });
  const label = segment === "teacher" ? "Guru" : "Siswa";
  return (
    <div>
      <PageHeader
        title={`Pesanan ${label}`}
        description={`${result.total} pesanan pada kanal ${label.toLowerCase()}.`}
        action={<Link className="btn btn-outline btn-sm" href={`/admin/pesanan?segment=${segment}`}>Filter lanjutan</Link>}
      />
      <div className="space-y-2 lg:hidden">
        {result.orders.map((order) => (
          <Link key={order.id} href={`/admin/pesanan/${order.id}`} className="admin-card flex items-center justify-between gap-3 p-3">
            <div className="min-w-0">
              <p className="font-bold text-brand-700">{order.orderNumber}</p>
              <p className="truncate text-xs text-ink-800">{order.customerName} · {order.schoolName ?? "—"}</p>
              <p className="text-[0.65rem] text-ink-500">{formatDateTime(order.createdAt)}</p>
            </div>
            <div className="text-right">
              <StatusBadge status={order.status} />
              <p className="mt-1 text-xs font-extrabold">{formatIDR(order.total)}</p>
            </div>
          </Link>
        ))}
      </div>
      <div className="admin-card hidden overflow-x-auto lg:block">
        <table className="data-table">
          <thead><tr><th>Nomor / tanggal</th><th>Pelanggan</th><th>Sekolah</th><th>Status</th><th>Omzet</th></tr></thead>
          <tbody>
            {result.orders.map((order) => (
              <tr key={order.id}>
                <td><Link className="font-bold text-brand-700" href={`/admin/pesanan/${order.id}`}>{order.orderNumber}</Link><span className="block text-[0.65rem] text-ink-400">{formatDateTime(order.createdAt)}</span></td>
                <td>{order.customerName}<span className="block text-[0.65rem] text-ink-400">{order.customerWhatsapp || "Tanpa WhatsApp"}</span></td>
                <td>{order.schoolName ?? "—"}</td>
                <td><StatusBadge status={order.status} /></td>
                <td className="font-bold">{formatIDR(order.total)}</td>
              </tr>
            ))}
            {result.orders.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-xs text-ink-500">Belum ada pesanan {label.toLowerCase()}.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
