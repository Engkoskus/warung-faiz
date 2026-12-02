import { Search } from "lucide-react";
import { listCustomers } from "@/lib/data/admin";
import { formatDate, formatIDR, formatNumber } from "@/lib/utils";
import { PageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pelanggan" };

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = await searchParams;
  const q = Array.isArray(search.q) ? search.q[0] ?? "" : search.q ?? "";
  const customers = await listCustomers(q);

  return (
    <div>
      <PageHeader title="Pelanggan" description={`${customers.length} pelanggan ditampilkan.`} />
      <form action="/admin/pelanggan" method="get" className="admin-card mb-4 flex gap-2 p-3">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input name="q" defaultValue={q} className="admin-input pl-9" placeholder="Cari nama atau nomor WhatsApp…" />
        </label>
        <button type="submit" className="btn btn-primary btn-sm">Cari</button>
      </form>

      <div className="admin-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Pelanggan</th>
                <th>Total pesanan</th>
                <th>Total belanja</th>
                <th>Terakhir pesan</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td>
                    <p className="font-bold text-ink-900">{customer.name}</p>
                    <p className="text-[0.62rem] text-ink-400">{customer.whatsapp}</p>
                    {customer.address && <p className="mt-0.5 line-clamp-1 text-[0.62rem] text-ink-400">{customer.address}</p>}
                  </td>
                  <td className="font-semibold">{formatNumber(customer.totalOrders)}</td>
                  <td className="font-semibold">{formatIDR(customer.totalSpent)}</td>
                  <td className="text-ink-500">{customer.lastOrderAt ? formatDate(customer.lastOrderAt, true) : "Belum pernah"}</td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-xs text-ink-400">
                    Belum ada pelanggan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
