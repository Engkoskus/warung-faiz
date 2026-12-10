import Link from "next/link";
import { saveCategoryAction } from "@/app/admin/actions";
import type { Category } from "@/lib/types";

export function CategoryForm({ category }: { category?: Category }) {
  return (
    <form action={saveCategoryAction} className="admin-card space-y-3 p-4 sm:p-5">
      {category && <input type="hidden" name="id" value={category.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="admin-label" htmlFor="category-name">Nama kategori</label>
          <input id="category-name" name="name" className="admin-input" defaultValue={category?.name ?? ""} required minLength={2} maxLength={80} />
        </div>
        <div>
          <label className="admin-label" htmlFor="category-slug">Slug</label>
          <input id="category-slug" name="slug" className="admin-input" defaultValue={category?.slug ?? ""} required pattern="[a-z0-9-]+" />
        </div>
        <div>
          <label className="admin-label" htmlFor="category-kind">Jenis</label>
          <select id="category-kind" name="kind" className="admin-input" defaultValue={category?.kind ?? "snack"}>
            <option value="snack">Camilan</option>
            <option value="printing">Percetakan</option>
            <option value="digital_invitation">Undangan digital</option>
          </select>
        </div>
        <div>
          <label className="admin-label" htmlFor="category-icon">Nama ikon</label>
          <input id="category-icon" name="icon" className="admin-input" defaultValue={category?.icon ?? "Package"} maxLength={40} />
          <p className="hint">Contoh: Cookie, Printer, Mail, Flame.</p>
        </div>
        <div>
          <label className="admin-label" htmlFor="category-sort">Urutan</label>
          <input id="category-sort" name="sortOrder" type="number" className="admin-input" defaultValue={category?.sortOrder ?? 0} min={0} />
        </div>
        <label className="flex items-end gap-2 pb-2 text-xs font-bold text-ink-700">
          <input type="checkbox" name="isActive" defaultChecked={category?.isActive ?? true} className="h-4 w-4 accent-brand-600" />
          Aktif
        </label>
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="category-description">Deskripsi</label>
          <textarea id="category-description" name="description" className="admin-input min-h-20" defaultValue={category?.description ?? ""} maxLength={400} />
        </div>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary btn-sm">
          {category ? "Simpan perubahan" : "Buat kategori"}
        </button>
        <Link href="/admin/kategori" className="btn btn-outline btn-sm">Batal</Link>
      </div>
    </form>
  );
}
