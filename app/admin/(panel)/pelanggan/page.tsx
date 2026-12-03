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
      <form action="/admin/pelanggan" method="get" className="admin-card mb-4 flex w-full max-w-full flex-col gap-2 p-3 sm:flex-row">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input name="q" defaultValue={q} className="admin-input pl-9" placeholder="Cari nama atau nomor WhatsApp…" />
        </label>
        <button type="submit" className="btn btn-primary btn-sm shrink-0">Cari</button>
      </form>

      <div className="admin-mobile-list mb-3 md:hidden">
        {customers.map((customer) => (
          <article key={customer.id} className="admin-card p-3">
            <div className="min-w-0">
              <p className="font-extrabold text-ink-900">{customer.name}</p>
              <p className="break-words text-xs text-ink-500">{customer.whatsapp}</p>
              {customer.address && (
                <p className="mt-1 line-clamp-2 text-[0.68rem] text-ink-500">{customer.address}</p>
              )}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-ink-50 p-2">
                <dt className="text-ink-500">Total pesanan</dt>
                <dd className="font-semibold text-ink-800">{formatNumber(customer.totalOrders)}</dd>
              </div>
              <div className="rounded-lg bg-ink-50 p-2">
                <dt className="text-ink-500">Total belanja</dt>
                <dd className="font-semibold text-ink-800">{formatIDR(customer.totalSpent)}</dd>
              </div>
              <div className="col-span-2 flex items-center justify-between gap-2 rounded-lg bg-ink-50 p-2">
                <dt className="text-ink-500">Terakhir pesan</dt>
                <dd className="font-semibold text-ink-800">
                  {customer.lastOrderAt ? formatDate(customer.lastOrderAt, true) : "Belum pernah"}
                </dd>
              </div>
            </dl>
          </article>
        ))}
        {customers.length === 0 && (
          <div className="admin-card p-10 text-center text-xs text-ink-400">
            Belum ada pelanggan.
          </div>
        )}
      </div>

      <div className="admin-card admin-table-desktop w-full max-w-full overflow-hidden">
        <div className="w-full max-w-full overflow-x-auto">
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
