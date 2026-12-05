import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { adminListProducts, listCategoriesAdmin } from "@/lib/data/admin";
import { getProductById } from "@/lib/data/catalog";
import { ProductForm } from "@/components/admin/product-form";
import { Banner, PageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit Produk" };

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const search = await searchParams;
  const error = Array.isArray(search.error) ? search.error[0] : search.error;
  const ok = Array.isArray(search.ok) ? search.ok[0] : search.ok;
  const [product, categories, all] = await Promise.all([
    getProductById(id, true),
    listCategoriesAdmin(),
    adminListProducts(),
  ]);
  if (!product || !all.some((item) => item.id === id)) notFound();

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link href="/admin/produk" className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 hover:text-brand-700">
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke produk
        </Link>
        <Link href={`/katalog/${product.slug}`} target="_blank" className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline">
          Lihat di toko <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
      <PageHeader title={product.name} description={`Slug: ${product.slug}`} />
      <Banner ok={ok} error={error} />
      <ProductForm product={product} categories={categories} />
    </div>
  );
}
