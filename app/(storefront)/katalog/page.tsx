import Link from "next/link";
import type { Metadata } from "next";
import { PackageSearch, Search } from "lucide-react";
import { getCategories, getProducts } from "@/lib/data/catalog";
import { ProductCard } from "@/components/storefront/product-card";
import type { ProductKind } from "@/lib/types";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog",
  description:
    "Jelajahi katalog percetakan dan camilan WARUNG FAIZ. Filter berdasarkan kategori, cari produk, lalu tambahkan ke keranjang.",
};

type RawSearch = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function buildHref(
  current: RawSearch,
  patch: Record<string, string | undefined>
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(current)) {
    const first = one(value);
    if (first) params.set(key, first);
  }
  for (const [key, value] of Object.entries(patch)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  const query = params.toString();
  return `/katalog${query ? `?${query}` : ""}`;
}

const SORTS = [
  ["", "Rekomendasi"],
  ["newest", "Terbaru"],
  ["price-asc", "Harga terendah"],
  ["price-desc", "Harga tertinggi"],
  ["name", "Nama A-Z"],
] as const;

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<RawSearch>;
}) {
  const raw = await searchParams;
  const kindParam = one(raw.jenis);
  const kind: ProductKind | undefined =
    kindParam === "printing" ||
    kindParam === "snack" ||
    kindParam === "digital_invitation"
      ? kindParam
      : undefined;
  const categorySlug = one(raw.kategori) || undefined;
  const search = one(raw.q).trim();
  const sortParam = one(raw.urut);
  const sort = (["newest", "price-asc", "price-desc", "name"] as const).find(
    (value) => value === sortParam
  );

  const [categories, products] = await Promise.all([
    getCategories({ kind }),
    getProducts({
      kind,
      categorySlug,
      search: search || undefined,
      sort,
      limit: 200,
    }),
  ]);

  return (
    <div className="container-page py-6 sm:py-10">
      <nav className="text-[0.7rem] font-semibold text-ink-400" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-700">Beranda</Link>
        <span className="mx-1.5">/</span>
        <span className="text-ink-700">Katalog</span>
      </nav>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink-950 sm:text-4xl">
            Katalog WARUNG FAIZ
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-500">
            Pilih percetakan, camilan, atau undangan digital. Semua pesanan
            dikonfirmasi admin melalui WhatsApp.
          </p>
        </div>
        <p className="chip chip-navy">{products.length} produk</p>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {[
          ["", "Semua"],
          ["printing", "Percetakan"],
          ["snack", "Camilan"],
          ["digital_invitation", "Undangan digital"],
        ].map(([value, label]) => (
          <Link
            key={label}
            href={buildHref(raw, { jenis: value || undefined, kategori: undefined })}
            className={cn(
              "rounded-xl border px-3.5 py-2 text-xs font-extrabold transition",
              kindParam === value
                ? "border-brand-400 bg-brand-500 text-white"
                : "border-ink-200 bg-white text-ink-600 hover:border-brand-300"
            )}
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <aside className="surface min-w-0 p-4">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-ink-500">
            Kategori
          </h2>
          {/* Mobile: horizontal scroll; Desktop: vertical grid */}
          <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1 lg:grid lg:overflow-visible lg:pb-0">
            <Link
              href={buildHref(raw, { kategori: undefined })}
              className={cn(
                "shrink-0 rounded-lg px-3 py-2 text-xs font-bold transition-all active:scale-95 lg:shrink",
                !categorySlug
                  ? "bg-brand-500 text-white shadow-sm"
                  : "bg-ink-50 text-ink-600 hover:bg-ink-100"
              )}
            >
              Semua
            </Link>
            {categories.map((category) => (
              <Link
                key={category.id}
                href={buildHref(raw, { kategori: category.slug })}
                className={cn(
                  "shrink-0 rounded-lg px-3 py-2 text-xs font-bold transition-all active:scale-95 lg:shrink",
                  categorySlug === category.slug
                    ? "bg-brand-500 text-white shadow-sm"
                    : "bg-ink-50 text-ink-600 hover:bg-ink-100"
                )}
              >
                {category.name}
              </Link>
            ))}
          </div>
        </aside>

        <div className="min-w-0">
          <div className="surface flex flex-col gap-2 p-3">
            <form action="/katalog" method="get" className="flex gap-2">
              {kind && <input type="hidden" name="jenis" value={kind} />}
              {categorySlug && (
                <input type="hidden" name="kategori" value={categorySlug} />
              )}
              <label className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  className="input pl-9"
                  name="q"
                  defaultValue={search}
                  placeholder="Cari produk…"
                  maxLength={80}
                  autoComplete="off"
                />
              </label>
              <button type="submit" className="btn btn-primary shrink-0">
                Cari
              </button>
            </form>
            <form action="/katalog" method="get" className="flex items-center gap-2">
              {kind && <input type="hidden" name="jenis" value={kind} />}
              {categorySlug && (
                <input type="hidden" name="kategori" value={categorySlug} />
              )}
              {search && <input type="hidden" name="q" value={search} />}
              <select name="urut" defaultValue={sort ?? ""} className="input flex-1">
                {SORTS.map(([value, label]) => (
                  <option key={label} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-outline shrink-0">
                Urutkan
              </button>
            </form>
          </div>

          {search && (
            <p className="mt-3 text-xs text-ink-500">
              Hasil untuk <strong className="text-ink-800">“{search}”</strong>
              {categorySlug ? " di kategori terpilih" : ""}.
            </p>
          )}

          {products.length === 0 ? (
            <div className="surface mt-4 flex flex-col items-center justify-center px-5 py-14 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
                <PackageSearch className="h-6 w-6" />
              </span>
              <h2 className="mt-4 text-lg font-extrabold text-ink-950">
                Produk tidak ditemukan
              </h2>
              <p className="mt-1.5 max-w-sm text-sm text-ink-500">
                Coba kata kunci lain atau hapus filter kategori.
              </p>
              <Link href="/katalog" className="btn btn-primary mt-4">
                Reset filter
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
