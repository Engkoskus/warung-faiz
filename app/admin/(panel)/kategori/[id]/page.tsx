import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { listCategoriesAdmin } from "@/lib/data/admin";
import { CategoryForm } from "@/components/admin/category-form";
import { Banner, PageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit Kategori" };

export default async function EditCategoryPage({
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
  const categories = await listCategoriesAdmin();
  const category = categories.find((item) => item.id === id);
  if (!category) notFound();

  return (
    <div>
      <Link href="/admin/kategori" className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 hover:text-brand-700">
        <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke kategori
      </Link>
      <PageHeader title={category.name} description={`Slug: ${category.slug}`} />
      <Banner ok={ok} error={error} />
      <CategoryForm category={category} />
    </div>
  );
}
