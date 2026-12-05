"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function AdminPanelError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[admin-panel] error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50">
        <AlertTriangle className="h-8 w-8 text-red-500" />
      </div>
      <div>
        <h2 className="text-lg font-extrabold text-ink-900">Terjadi kesalahan</h2>
        <p className="mt-1 text-sm text-ink-500">
          {error.message || "Gagal memuat halaman ini. Coba muat ulang."}
        </p>
        {error.digest && (
          <p className="mt-1 text-[0.65rem] text-ink-400">Kode: {error.digest}</p>
        )}
      </div>
      <button
        type="button"
        onClick={reset}
        className="btn btn-primary btn-sm flex items-center gap-1.5"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Coba lagi
      </button>
    </div>
  );
}
