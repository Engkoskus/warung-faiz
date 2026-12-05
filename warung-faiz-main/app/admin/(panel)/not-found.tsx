import Link from "next/link";
import { Home, SearchX } from "lucide-react";

export default function AdminNotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-ink-100">
        <SearchX className="h-8 w-8 text-ink-400" />
      </div>
      <div>
        <h2 className="text-lg font-extrabold text-ink-900">Halaman tidak ditemukan</h2>
        <p className="mt-1 text-sm text-ink-500">
          Halaman yang Anda cari tidak ada atau sudah dipindah.
        </p>
      </div>
      <Link href="/admin" className="btn btn-primary btn-sm flex items-center gap-1.5">
        <Home className="h-3.5 w-3.5" />
        Kembali ke Dashboard
      </Link>
    </div>
  );
}
