"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Upload } from "lucide-react";

export function PaymentProofForm({
  orderNumber,
  token,
  hasProof,
}: {
  orderNumber: string;
  token: string;
  hasProof: boolean;
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const up = await fetch("/api/uploads", { method: "POST", body: form });
      const uploaded = (await up.json().catch(() => null)) as
        | { id?: string; error?: string }
        | null;
      if (!up.ok || !uploaded?.id) {
        throw new Error(uploaded?.error ?? "Gagal mengunggah bukti.");
      }
      const res = await fetch("/api/orders/payment-proof", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orderNumber, token, fileId: uploaded.id }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Gagal menyimpan bukti.");
      setFile(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kendala. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      {hasProof && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-2.5 py-2 text-[0.7rem] font-semibold text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5" /> Bukti pembayaran sudah terkirim.
          Anda bisa mengunggah ulang jika salah.
        </div>
      )}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        className="block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-brand-100 file:px-3 file:py-2 file:text-xs file:font-bold file:text-brand-800"
      />
      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
      <button
        type="button"
        onClick={submit}
        disabled={!file || busy}
        className="btn btn-primary w-full"
      >
        <Upload className="h-4 w-4" />
        {busy ? "Mengirim…" : hasProof ? "Kirim ulang bukti" : "Kirim bukti pembayaran"}
      </button>
    </div>
  );
}
