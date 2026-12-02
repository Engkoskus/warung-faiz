import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { listCategoriesAdmin } from "@/lib/data/admin";
import { toggleCategoryAction } from "@/app/admin/actions";
import { Banner, PageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kategori" };

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = await searchParams;
  const ok = Array.isArray(search.ok) ? search.ok[0] : search.ok;
  const error = Array.isArray(search.error) ? search.error[0] : search.error;
  const categories = await listCategoriesAdmin();

  return (
    <div>
      <PageHeader
        title="Kategori"
        description={`${categories.length} kategori terdaftar.`}
        action={
          <Link href="/admin/kategori/baru" className="btn btn-primary btn-sm">
            <Plus className="h-3.5 w-3.5" /> Kategori baru
          </Link>
        }
      />
      <Banner ok={ok} error={error} />
      <div className="admin-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Jenis</th>
                <th>Urutan</th>
                <th>Status</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id}>
                  <td>
                    <p className="font-bold text-ink-900">{category.name}</p>
                    <p className="text-[0.62rem] text-ink-400">{category.slug}</p>
                  </td>
                  <td>
                    <span className={`chip ${category.kind === "printing" ? "chip-brand" : "chip-amber"}`}>
                      {category.kind === "printing" ? "Percetakan" : "Camilan"}
                    </span>
                  </td>
                  <td className="text-ink-600">{category.sortOrder}</td>
                  <td>
                    <span className={`chip ${category.isActive ? "chip-green" : "chip-navy"}`}>
                      {category.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-1.5">
                      <Link href={`/admin/kategori/${category.id}`} className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 hover:bg-brand-50 hover:text-brand-700" aria-label={`Edit ${category.name}`}>
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <form action={toggleCategoryAction}>
                        <input type="hidden" name="id" value={category.id} />
                        <button type="submit" className="rounded-lg px-2 py-1.5 text-[0.65rem] font-bold text-ink-500 hover:bg-ink-50">
                          {category.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
