"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { analyzePrintFile } from "@/lib/printing/analyze-file";
import type { PrintServiceRate } from "@/lib/types";
import { formatIDR } from "@/lib/utils";

type Segment = "student" | "teacher";
type Result = {
  orderNumber: string;
  total: number;
  orderPath: string;
  whatsappUrl: string;
};

export function PrintServiceOrderForm({
  segment,
  initialRates,
  prefill,
}: {
  segment: Segment;
  initialRates: PrintServiceRate[];
  prefill?: {
    serviceCode: string;
    paperType: string;
    pageCount: number;
    copies: number;
    colorMode: "black_white" | "color";
    sides: "single" | "duplex";
    finishing: boolean;
  };
}) {
  const [rates, setRates] = useState(initialRates);
  const [rateId, setRateId] = useState(
    initialRates.find((rate) =>
      rate.serviceCode === prefill?.serviceCode &&
      rate.paperType === prefill.paperType
    )?.id ?? initialRates[0]?.id ?? ""
  );
  const [studentName, setStudentName] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [schoolLevel, setSchoolLevel] = useState("SMP");
  const [studentClass, setStudentClass] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [pages, setPages] = useState(prefill?.pageCount ?? 1);
  const [copies, setCopies] = useState(prefill?.copies ?? 1);
  const [colorMode, setColorMode] = useState<"black_white" | "color">(prefill?.colorMode ?? "black_white");
  const [sides, setSides] = useState<"single" | "duplex">(prefill?.sides ?? "single");
  const [finishing, setFinishing] = useState(prefill?.finishing ?? false);
  const [note, setNote] = useState("");
  const [uploadId, setUploadId] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [fileBusy, setFileBusy] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (rates.length > 0) return;
    fetch(`/api/print-services?segment=${segment}`, { cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json()) as PrintServiceRate[] | { error?: string };
        if (!response.ok || !Array.isArray(data)) {
          throw new Error(!Array.isArray(data) ? data.error : "Tarif belum tersedia.");
        }
        setRates(data);
        setRateId(data.find((rate) =>
          rate.serviceCode === prefill?.serviceCode &&
          rate.paperType === prefill.paperType
        )?.id ?? data[0]?.id ?? "");
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Gagal memuat tarif."));
  }, [rates.length, segment, prefill]);

  const selectedRate = rates.find((rate) => rate.id === rateId) ?? null;
  const perPage = useMemo(() => {
    if (!selectedRate) return 0;
    if (colorMode === "color") {
      return sides === "duplex" ? selectedRate.colorDuplex : selectedRate.colorSingle;
    }
    return sides === "duplex"
      ? selectedRate.blackWhiteDuplex
      : selectedRate.blackWhiteSingle;
  }, [colorMode, selectedRate, sides]);
  const estimate = selectedRate
    ? (perPage * pages + (finishing ? selectedRate.finishingPrice : 0)) * copies
    : 0;

  async function upload(file: File | undefined) {
    if (!file) return;
    setError("");
    setFileBusy(true);
    setUploadId(null);
    setFileName("");
    try {
      const isWordDocument =
        file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      const analysis = isWordDocument ? null : await analyzePrintFile(file);
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/uploads", { method: "POST", body: form });
      const data = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error ?? "Unggah file gagal.");
      setUploadId(data.id);
      setFileName(file.name);
      if (analysis) setPages(analysis.pageCount);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "File tidak dapat diproses.");
    } finally {
      setFileBusy(false);
    }
  }

  async function removeUpload() {
    if (!uploadId) return;
    setError("");
    try {
      const response = await fetch(`/api/uploads?fileId=${encodeURIComponent(uploadId)}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "File gagal dihapus.");
      setUploadId(null);
      setFileName("");
      setPages(1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "File gagal dihapus.");
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (!selectedRate) throw new Error("Tarif layanan belum tersedia.");
      if (copies < selectedRate.minimumCopies) {
        throw new Error(`Minimal ${selectedRate.minimumCopies} rangkap untuk layanan ini.`);
      }
      const response = await fetch("/api/print-orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          segment,
          serviceCode: selectedRate.serviceCode,
          paperType: selectedRate.paperType,
          studentName: segment === "student" ? studentName : undefined,
          schoolName: segment === "student" ? schoolName : undefined,
          schoolLevel: segment === "student" ? schoolLevel : undefined,
          studentClass: segment === "student" ? studentClass : undefined,
          whatsapp: segment === "student" ? whatsapp : undefined,
          uploadId,
          pageCount: pages,
          copies,
          colorMode,
          sides,
          finishing,
          note,
        }),
      });
      const data = (await response.json()) as Result & { error?: string };
      if (!response.ok || !data.orderNumber) throw new Error(data.error ?? "Pesanan tidak berhasil dibuat.");
      setResult(data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Pesanan tidak berhasil dibuat.");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <section className="surface mx-auto max-w-xl p-6 text-center">
        <h2 className="text-xl font-extrabold text-ink-950">Pesanan tersimpan</h2>
        <p className="mt-2 text-sm text-ink-600">
          Nomor <strong>{result.orderNumber}</strong> · Estimasi {formatIDR(result.total)}
        </p>
        <p className="mt-2 text-xs text-ink-500">
          WhatsApp yang terbuka tidak berarti pesanan telah dikonfirmasi. Tunggu konfirmasi admin.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <a className="btn btn-wa" href={result.whatsappUrl} target="_blank" rel="noopener noreferrer">
            Konfirmasi lewat WhatsApp
          </a>
          <Link className="btn btn-outline" href={result.orderPath}>Lihat pesanan</Link>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className="surface mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
      {segment === "student" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-bold text-ink-700">
            Nama siswa
            <input className="admin-input mt-1" value={studentName} onChange={(e) => setStudentName(e.target.value)} required maxLength={100} />
          </label>
          <label className="text-xs font-bold text-ink-700">
            Asal sekolah
            <input className="admin-input mt-1" value={schoolName} onChange={(e) => setSchoolName(e.target.value)} required maxLength={120} />
          </label>
          <label className="text-xs font-bold text-ink-700">
            Jenjang
            <select className="admin-input mt-1" value={schoolLevel} onChange={(e) => setSchoolLevel(e.target.value)}>
              <option>SD</option><option>SMP</option><option>SMA</option><option>SMK</option>
            </select>
          </label>
          <label className="text-xs font-bold text-ink-700">
            Kelas
            <input className="admin-input mt-1" value={studentClass} onChange={(e) => setStudentClass(e.target.value)} required maxLength={40} />
          </label>
          <label className="text-xs font-bold text-ink-700 sm:col-span-2">
            WhatsApp (opsional)
            <input className="admin-input mt-1" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} inputMode="tel" maxLength={24} placeholder="Untuk pemberitahuan pesanan" />
          </label>
        </div>
      )}

      {rates.length === 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Tarif untuk kanal ini belum diaktifkan. Silakan hubungi admin.
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-bold text-ink-700">
              Jenis layanan
              <select className="admin-input mt-1" value={rateId} onChange={(e) => setRateId(e.target.value)}>
                {rates.map((rate) => (
                  <option key={rate.id} value={rate.id}>{rate.serviceName} · {rate.paperType}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-bold text-ink-700">
              Dokumen (PDF atau gambar)
              <input className="admin-input mt-1" type="file" accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png,image/webp" disabled={fileBusy} onChange={(e) => void upload(e.target.files?.[0])} />
              <span className="mt-1 block font-normal text-ink-500">{fileBusy ? "Menganalisis dan mengunggah…" : fileName || "PDF/Word/gambar, maksimal 10 MB. Jumlah halaman Word diisi manual. File privat."}</span>
              {uploadId && <button type="button" className="mt-1 text-[0.7rem] font-bold text-red-700 underline" onClick={() => void removeUpload()}>Hapus file sebelum checkout</button>}
            </label>
            <label className="text-xs font-bold text-ink-700">
              Jumlah halaman
              <input className="admin-input mt-1" type="number" min={1} max={300} value={pages} onChange={(e) => setPages(Math.max(1, Number(e.target.value)))} required />
            </label>
            <label className="text-xs font-bold text-ink-700">
              Jumlah rangkap
              <input className="admin-input mt-1" type="number" min={selectedRate?.minimumCopies ?? 1} max={999} value={copies} onChange={(e) => setCopies(Math.max(1, Number(e.target.value)))} required />
            </label>
            <label className="text-xs font-bold text-ink-700">
              Jenis cetakan
              <select className="admin-input mt-1" value={colorMode} onChange={(e) => setColorMode(e.target.value as "black_white" | "color")}>
                <option value="black_white">Hitam putih</option>
                <option value="color">Warna</option>
              </select>
            </label>
            <label className="text-xs font-bold text-ink-700">
              Sisi cetak
              <select className="admin-input mt-1" value={sides} onChange={(e) => setSides(e.target.value as "single" | "duplex")}>
                <option value="single">Satu sisi</option>
                <option value="duplex">Bolak-balik</option>
              </select>
            </label>
          </div>
          {selectedRate && selectedRate.finishingPrice > 0 && (
            <label className="flex items-center gap-2 text-xs font-semibold text-ink-700">
              <input type="checkbox" checked={finishing} onChange={(e) => setFinishing(e.target.checked)} />
              Tambahkan finishing/jilid ({formatIDR(selectedRate.finishingPrice)} per rangkap)
            </label>
          )}
          <label className="block text-xs font-bold text-ink-700">
            Catatan tambahan
            <textarea className="admin-input mt-1 min-h-20" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
          </label>
          <div className="rounded-xl border border-brand-200 bg-brand-50 p-4">
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-ink-600">{pages} halaman × {copies} rangkap</span>
              <strong className="text-lg text-brand-800">{formatIDR(estimate)}</strong>
            </div>
            <p className="mt-1 text-[0.7rem] text-ink-600">
              Estimasi berdasarkan tarif admin. Harga akhir menunggu pemeriksaan dan konfirmasi admin.
            </p>
          </div>
          <p aria-live="polite" className="text-sm text-red-700">{error}</p>
          <button type="submit" className="btn btn-primary w-full" disabled={busy || fileBusy}>
            {busy ? "Menyimpan pesanan…" : "Pesan Cetak Sekarang"}
          </button>
        </>
      )}
    </form>
  );
}
