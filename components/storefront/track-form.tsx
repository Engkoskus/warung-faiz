"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Search } from "lucide-react";

export function TrackForm() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [token, setToken] = useState("");
  const [useToken, setUseToken] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(useToken ? { orderNumber, token } : { orderNumber, whatsapp }),
      });
      const data = (await res.json().catch(() => null)) as
        | { orderPath?: string; error?: string }
        | null;
      if (!res.ok || !data?.orderPath) {
        setError(data?.error ?? "Pesanan tidak ditemukan.");
        return;
      }
      router.push(data.orderPath);
    } catch {
      setError("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="surface mx-auto max-w-xl p-5 sm:p-7">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <Search className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-center text-xl font-extrabold text-ink-950">
        Lacak pesanan Anda
      </h2>
      <p className="mt-1.5 text-center text-sm text-ink-500">
        Cari pesanan dengan WhatsApp, atau gunakan token akses dari tautan pesanan.
      </p>

      <div className="mt-5 space-y-3">
        <div>
          <label className="label" htmlFor="track-order">Nomor pesanan</label>
          <input
            id="track-order"
            className="input uppercase"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="WF-YYMMDD-XXXX"
            required
            minLength={4}
            maxLength={40}
            autoCapitalize="characters"
          />
        </div>
        {!useToken && <div>
          <label className="label" htmlFor="track-wa">Nomor WhatsApp</label>
          <input
            id="track-wa"
            className="input"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="08xxxxxxxxxx"
            required
            inputMode="tel"
            autoComplete="tel"
          />
        </div>}
        {useToken && <div>
          <label className="label" htmlFor="track-token">Token akses pesanan</label>
          <input id="track-token" className="input" value={token} onChange={(e) => setToken(e.target.value)} required minLength={32} maxLength={200} autoComplete="off" />
        </div>}
        <button type="button" className="text-left text-xs font-bold text-brand-700 underline" onClick={() => setUseToken((current) => !current)}>
          {useToken ? "Gunakan nomor WhatsApp" : "Tidak memakai WhatsApp? Gunakan token akses"}
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
          {error}
        </p>
      )}

      <button type="submit" className="btn btn-primary mt-4 w-full" disabled={loading}>
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Mencari…
          </>
        ) : (
          <>
            <Search className="h-4 w-4" /> Lacak pesanan
          </>
        )}
      </button>
    </form>
  );
}
