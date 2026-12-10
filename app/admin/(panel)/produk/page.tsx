import Link from "next/link";
import { Pencil, Plus, Search } from "lucide-react";
import { adminListProducts } from "@/lib/data/admin";
import { toggleProductAction } from "@/app/admin/actions";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { Banner, PageHeader } from "@/components/admin/ui";
import { formatIDR, safeImageUrl } from "@/lib/utils";
import { totalStock } from "@/lib/data/catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Produk" };

type RawSearch = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] ?? "" : value ?? "";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearch>;
}) {
  const search = await searchParams;
  const q = one(search.q).trim().toLowerCase();
  const kind = one(search.jenis);
  const ok = one(search.ok);
  const error = one(search.error);

  const all = await adminListProducts();
  const products = all.filter((product) => {
    if (kind && product.kind !== kind) return false;
    if (!q) return true;
    return (
      product.name.toLowerCase().includes(q) ||
      product.slug.toLowerCase().includes(q) ||
      (product.categoryName ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageHeader
        title="Produk"
        description={`${all.length} produk terdaftar, ${all.filter((p) => p.isActive).length} aktif.`}
        action={
          <Link href="/admin/produk/baru" className="btn btn-primary btn-sm">
            <Plus className="h-3.5 w-3.5" /> Produk baru
          </Link>
        }
      />
      <Banner ok={ok} error={error} />

      <form action="/admin/produk" method="get" className="admin-card mb-4 flex flex-col gap-2 p-3 sm:flex-row">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            name="q"
            defaultValue={q}
            className="admin-input pl-9"
            placeholder="Cari nama, slug, atau kategori…"
          />
        </label>
        <select name="jenis" defaultValue={kind} className="admin-input sm:w-44">
          <option value="">Semua jenis</option>
          <option value="printing">Percetakan</option>
          <option value="snack">Camilan</option>
          <option value="digital_invitation">Undangan digital</option>
        </select>
        <button type="submit" className="btn btn-primary btn-sm">Filter</button>
      </form>

      {/* Mobile: card list */}
      <div className="space-y-2 lg:hidden">
        {products.length === 0 && (
          <div className="admin-card p-8 text-center text-xs text-ink-400">Tidak ada produk yang cocok.</div>
        )}
        {products.map((product) => {
          const image = safeImageUrl(product.imageUrl);
          const stock = totalStock(product);
          return (
            <div key={product.id} className="admin-card flex items-center gap-3 p-3.5">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-brand-50">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-ink-900 text-sm">{product.name}</p>
                <p className="text-[0.65rem] text-ink-400 mt-0.5">{product.categoryName ?? "—"} · {formatIDR(product.price)}</p>
                <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                  <span className={`chip ${product.isActive ? "chip-green" : "chip-navy"}`}>
                    {product.isActive ? "Aktif" : "Nonaktif"}
                  </span>
                  {product.kind === "digital_invitation" ? (
                    <span className="chip chip-green">Digital · tersedia</span>
                  ) : (
                    <span className={`chip ${stock <= 0 ? "chip-red" : stock <= 10 ? "chip-amber" : "chip-green"}`}>
                      Stok {stock}
                    </span>
                  )}
                </div>
              </div>
              <div className="shrink-0 flex flex-col gap-1 items-end">
                <Link
                  href={`/admin/produk/${product.id}`}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
                  aria-label={`Edit ${product.name}`}
                >
                  <Pencil className="h-4 w-4" />
                </Link>
                <form action={toggleProductAction}>
                  <input type="hidden" name="id" value={product.id} />
                  <button type="submit" className="text-[0.6rem] font-bold text-ink-400 px-1">
                    {product.isActive ? "Nonaktif" : "Aktifkan"}
                  </button>
                </form>
                {!product.isActive && (
                  <DeleteProductButton
                    productId={product.id}
                    productName={product.name}
                    compact
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop: tabel */}
      <div className="admin-card hidden overflow-hidden lg:block">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Produk</th>
                <th>Kategori</th>
                <th>Harga</th>
                <th>Stok</th>
                <th>Status</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const image = safeImageUrl(product.imageUrl);
                const stock = totalStock(product);
                return (
                  <tr key={product.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-brand-50">
                          {image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={image} alt="" className="h-full w-full object-cover" />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink-900">{product.name}</p>
                          <p className="text-[0.62rem] text-ink-400">
                            {product.slug} · {product.variants.length} varian
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="text-ink-600">{product.categoryName ?? "—"}</td>
                    <td className="font-semibold text-ink-800">{formatIDR(product.price)}</td>
                    <td>
                      {product.kind === "digital_invitation" ? (
                        <span className="chip chip-green">Digital · tersedia</span>
                      ) : (
                        <span className={`chip ${stock <= 0 ? "chip-red" : stock <= 10 ? "chip-amber" : "chip-green"}`}>
                          {stock} {product.unit}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`chip ${product.isActive ? "chip-green" : "chip-navy"}`}>
                        {product.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/produk/${product.id}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 hover:bg-brand-50 hover:text-brand-700"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <form action={toggleProductAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <button
                            type="submit"
                            className="rounded-lg px-2 py-1.5 text-[0.65rem] font-bold text-ink-500 hover:bg-ink-50"
                          >
                            {product.isActive ? "Nonaktifkan" : "Aktifkan"}
                          </button>
                        </form>
                        {!product.isActive && (
                          <DeleteProductButton
                            productId={product.id}
                            productName={product.name}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {products.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-ink-400">
                    Tidak ada produk yang cocok.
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
