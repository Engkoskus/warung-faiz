import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CategoryForm } from "@/components/admin/category-form";
import { Banner, PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Kategori Baru" };

export default async function NewCategoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = await searchParams;
  const error = Array.isArray(search.error) ? search.error[0] : search.error;
  return (
    <div>
      <Link href="/admin/kategori" className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 hover:text-brand-700">
        <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke kategori
      </Link>
      <PageHeader title="Kategori baru" description="Kelompokkan produk percetakan atau camilan." />
      <Banner error={error} />
      <CategoryForm />
    </div>
  );
}
