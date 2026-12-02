import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { listCategoriesAdmin } from "@/lib/data/admin";
import { ProductForm } from "@/components/admin/product-form";
import { Banner, PageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Produk Baru" };

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = await searchParams;
  const error = Array.isArray(search.error) ? search.error[0] : search.error;
  const categories = await listCategoriesAdmin();

  return (
    <div>
      <Link href="/admin/produk" className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 hover:text-brand-700">
        <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke produk
      </Link>
      <PageHeader title="Produk baru" description="Tambahkan produk percetakan atau camilan." />
      <Banner error={error} />
      <ProductForm categories={categories} />
    </div>
  );
}
