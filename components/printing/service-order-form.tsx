"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { analyzePrintFile } from "@/lib/printing/analyze-file";
import { estimatePrintServicePrice } from "@/lib/printing/service-pricing";
import type { PrintAnalysis, PrintColorTier, PrintServiceRate } from "@/lib/types";
import { formatIDR } from "@/lib/utils";

type Segment = "student" | "teacher";
type Result = {
  orderNumber: string;
  total: number;
  orderPath: string;
  whatsappUrl: string;
  adminOrderUrl?: string;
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
    colorMode: "black_white" | "color" | "mixed";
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
  const [manualTier, setManualTier] = useState<PrintColorTier>(
    prefill?.colorMode === "black_white" ? "blackWhite" : "fullColor"
  );
  const [automaticAnalysis, setAutomaticAnalysis] = useState<PrintAnalysis | null>(null);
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

  const selectedRate = segment === "student"
    ? rates[0] ?? null
    : rates.find((rate) => rate.id === rateId) ?? null;
  const printAnalysis = useMemo<PrintAnalysis>(() => {
    if (automaticAnalysis) return automaticAnalysis;
    if (segment === "student") {
      return {
        pageCount: 0,
        blackWhitePages: 0,
        lightColorPages: 0,
        mediumColorPages: 0,
        fullColorPages: 0,
      };
    }
    return {
      pageCount: pages,
      blackWhitePages: manualTier === "blackWhite" ? pages : 0,
      lightColorPages: manualTier === "lightColor" ? pages : 0,
      mediumColorPages: manualTier === "mediumColor" ? pages : 0,
      fullColorPages: manualTier === "fullColor" ? pages : 0,
    };
  }, [automaticAnalysis, manualTier, pages, segment]);
  const estimate = selectedRate
    ? estimatePrintServicePrice({
        rate: selectedRate,
        analysis: printAnalysis,
        copies,
        sides,
        finishing,
      })
    : { unitPrice: 0, subtotal: 0 };

  async function upload(file: File | undefined) {
    if (!file) return;
    setError("");
    setFileBusy(true);
    setUploadId(null);
    setFileName("");
    setAutomaticAnalysis(null);
    try {
      const fileAnalysis = await analyzePrintFile(file);
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/uploads", { method: "POST", body: form });
      const data = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error ?? "Unggah file gagal.");
      setUploadId(data.id);
      setFileName(file.name);
      setAutomaticAnalysis(fileAnalysis);
      setPages(fileAnalysis.pageCount);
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
      setAutomaticAnalysis(null);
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
      if (segment === "student" && (!uploadId || !automaticAnalysis)) {
        throw new Error("Unggah dokumen agar halaman dan tarif dapat dihitung otomatis.");
      }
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
          pageCount: printAnalysis.pageCount,
          analysis: printAnalysis,
          copies,
          sides,
          finishing,
          note,
        }),
      });
      const data = (await response.json()) as Result & { error?: string };
      if (
        !response.ok ||
        !data.orderNumber ||
        !data.orderPath ||
        !data.whatsappUrl ||
        (segment === "teacher" && !data.adminOrderUrl)
      ) {
        throw new Error(data.error ?? "Pesanan tidak berhasil dibuat.");
      }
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
        <h2 className="text-xl font-extrabold text-ink-950">
          {segment === "teacher" ? "Pesanan Mitra Guru tersimpan" : "Pesanan tersimpan"}
        </h2>
        <p className="mt-2 text-sm text-ink-600">
          Nomor <strong>{result.orderNumber}</strong> · Estimasi {formatIDR(result.total)}
        </p>
        {result.total >= 100_000 && (
          <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {segment === "teacher"
              ? result.total >= 500_000
                ? `Status Mitra Guru: Pesanan ≥ Rp500.000 memerlukan DP 30% (${formatIDR(Math.ceil(result.total * 0.3))}) setelah file dicek dan dikonfirmasi admin.`
                : "Status Mitra Guru: Pesanan bebas DP dan langsung diproses setelah dikonfirmasi admin."
              : `Pesanan ≥ Rp100.000 memerlukan DP 50% (${formatIDR(Math.ceil(result.total * 0.5))}) setelah file dicek dan dikonfirmasi admin.`}
          </p>
        )}
        <p className="mt-2 text-xs text-ink-500">
          {segment === "teacher"
            ? "Klik tombol WhatsApp untuk mengirim konfirmasi pesanan kepada admin."
            : "WhatsApp yang terbuka tidak berarti pesanan telah dikonfirmasi. Tunggu konfirmasi admin."}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <a className="btn btn-wa w-full sm:w-auto" href={result.whatsappUrl} target="_blank" rel="noopener noreferrer">
            {segment === "teacher"
              ? "Konfirmasi pesanan ke admin"
              : "Konfirmasi lewat WhatsApp"}
          </a>
          <Link className="btn btn-outline" href={result.orderPath}>Lihat pesanan</Link>
          {segment === "teacher" && result.adminOrderUrl && (
            <a
              className="btn btn-outline w-full sm:w-auto"
              href={result.adminOrderUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Tautan konfirmasi admin
            </a>
          )}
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
            {segment === "student" ? (
              <div className="text-xs font-bold text-ink-700">
                Kategori cetak siswa
                <p className="admin-input mt-1 font-semibold">
                  {selectedRate ? `${selectedRate.serviceName} · ${selectedRate.paperType}` : "Tarif belum tersedia"}
                </p>
              </div>
            ) : (
              <label className="text-xs font-bold text-ink-700">
                Jenis layanan
                <select className="admin-input mt-1" value={rateId} onChange={(e) => setRateId(e.target.value)}>
                  {rates.map((rate) => (
                    <option key={rate.id} value={rate.id}>{rate.serviceName} · {rate.paperType}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="text-xs font-bold text-ink-700">
              Dokumen (PDF, Word, atau gambar)
              <input className="admin-input mt-1" type="file" accept=".pdf,.docx,.jpg,.jpeg,.png,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png,image/webp" disabled={fileBusy} onChange={(e) => void upload(e.target.files?.[0])} />
              <span className="mt-1 block font-normal text-ink-500">{fileBusy ? "Menganalisis dan mengunggah…" : fileName || "PDF/Word/gambar, maksimal 10 MB. File privat."}</span>
              {uploadId && <button type="button" className="mt-1 text-[0.7rem] font-bold text-red-700 underline" onClick={() => void removeUpload()}>Hapus file sebelum checkout</button>}
            </label>
            <label className="text-xs font-bold text-ink-700">
              Jumlah halaman
              <input className="admin-input mt-1" type="number" min={1} max={300} value={automaticAnalysis?.pageCount ?? (segment === "student" ? "" : pages)} disabled={segment === "student" || automaticAnalysis !== null} onChange={(e) => setPages(Math.max(1, Number(e.target.value)))} required={segment === "teacher"} />
              {automaticAnalysis && <span className="mt-1 block font-normal text-ink-500">{fileName.toLowerCase().endsWith(".docx") ? "Perkiraan halaman dibaca otomatis dari metadata/isi Word." : "Jumlah halaman dibaca otomatis dari file."}</span>}
              {segment === "student" && !automaticAnalysis && <span className="mt-1 block font-normal text-ink-500">Unggah file untuk menghitung halaman otomatis.</span>}
            </label>
            <label className="text-xs font-bold text-ink-700">
              Jumlah rangkap
              <input className="admin-input mt-1" type="number" min={selectedRate?.minimumCopies ?? 1} max={999} value={copies} onChange={(e) => setCopies(Math.max(1, Number(e.target.value)))} required />
            </label>
            {segment === "teacher" && !automaticAnalysis && (
              <label className="text-xs font-bold text-ink-700">
                Kelas cetak (Word/tanpa file)
                <select className="admin-input mt-1" value={manualTier} onChange={(e) => setManualTier(e.target.value as PrintColorTier)}>
                  <option value="blackWhite">Hitam putih</option>
                  <option value="lightColor">Warna ringan</option>
                  <option value="mediumColor">Warna sedang</option>
                  <option value="fullColor">Full warna</option>
                </select>
              </label>
            )}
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
              <span className="text-ink-600">{automaticAnalysis?.pageCount ?? (segment === "student" ? "—" : pages)} halaman × {copies} rangkap</span>
              <strong className="text-lg text-brand-800">
                {segment === "student" && !automaticAnalysis ? "Unggah file" : formatIDR(estimate.subtotal)}
              </strong>
            </div>
            <ul className="mt-2 space-y-1 text-[0.7rem] text-ink-600">
              {([
                ["Hitam putih", printAnalysis.blackWhitePages, selectedRate?.blackWhiteSingle, selectedRate?.blackWhiteDuplex],
                ["Warna ringan", printAnalysis.lightColorPages, selectedRate?.lightColorSingle, selectedRate?.lightColorDuplex],
                ["Warna sedang", printAnalysis.mediumColorPages, selectedRate?.mediumColorSingle, selectedRate?.mediumColorDuplex],
                ["Full warna", printAnalysis.fullColorPages, selectedRate?.fullColorSingle, selectedRate?.fullColorDuplex],
              ] as const).map(([label, count, singleRate, duplexRate]) => {
                if (!count) return null;
                const pageRate = sides === "duplex" ? duplexRate : singleRate;
                return (
                  <li key={label} className="flex justify-between gap-3">
                    <span>{label}: {count} hlm × {copies} rangkap × {formatIDR(pageRate ?? 0)}</span>
                    <strong>{formatIDR(count * copies * (pageRate ?? 0))}</strong>
                  </li>
                );
              })}
              {finishing && selectedRate && selectedRate.finishingPrice > 0 && (
                <li className="flex justify-between gap-3">
                  <span>Finishing × {copies} rangkap</span>
                  <strong>{formatIDR(selectedRate.finishingPrice * copies)}</strong>
                </li>
              )}
            </ul>
            <p className="mt-1 text-[0.7rem] text-ink-600">
              PDF/gambar dianalisis otomatis per halaman dari area warna. Word diperkirakan dari metadata jumlah halaman dan format teks berwarna; hasilnya dapat berbeda dari hasil cetak sebenarnya. Tarif: B/W ≤0,5%; ringan ≤5%; sedang ≤30%; full warna &gt;30%. Estimasi akhir menunggu pemeriksaan admin.
            </p>
          </div>
          {estimate.subtotal >= 100_000 && (segment === "teacher" || automaticAnalysis) && (
            <div
              role="status"
              className={
                segment === "teacher" && estimate.subtotal < 500_000
                  ? "rounded-xl border-2 border-emerald-400 bg-emerald-50 p-4 text-xs text-emerald-950 shadow-sm"
                  : "rounded-xl border-2 border-amber-400 bg-amber-50 p-4 text-xs text-amber-950 shadow-md"
              }
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={
                    segment === "teacher" && estimate.subtotal < 500_000
                      ? "rounded-full bg-emerald-600 px-2.5 py-0.5 text-[0.7rem] font-extrabold uppercase tracking-wide text-white"
                      : "rounded-full bg-amber-600 px-2.5 py-0.5 text-[0.7rem] font-extrabold uppercase tracking-wide text-white"
                  }
                >
                  {segment === "teacher"
                    ? estimate.subtotal >= 500_000
                      ? "Wajib DP 30%"
                      : "Bebas DP"
                    : "Wajib DP 50%"}
                </span>
                <p className="text-sm font-extrabold">
                  {segment === "teacher"
                    ? estimate.subtotal >= 500_000
                      ? "Mitra Guru (Pesanan ≥ Rp500.000)"
                      : "Mitra Guru Terverifikasi"
                    : "Info Pesanan Besar (≥ Rp100.000)"}
                </p>
              </div>
              <p className="mt-2 leading-relaxed">
                {segment === "teacher"
                  ? estimate.subtotal >= 500_000
                    ? `Terima kasih sudah memesan di Warung Faiz. Untuk pesanan dalam jumlah sangat besar (≥ Rp500.000), diperlukan DP ringan 30% (${formatIDR(Math.ceil(estimate.subtotal * 0.3))}) untuk mengamankan stok kertas setelah file dicek admin. Sisa pembayaran dilunasi saat dokumen diambil atau diantar.`
                    : "Terima kasih sudah memesan di Warung Faiz. Pesanan Anda bebas DP dan akan langsung diproses setelah file dicek oleh admin. Pembayaran dapat dilakukan saat dokumen diambil atau diantar."
                  : `Untuk menjaga kelancaran antrean dan ketersediaan bahan cetak, pesanan ini memerlukan DP 50% (${formatIDR(Math.ceil(estimate.subtotal * 0.5))}) setelah file Anda dicek dan dikonfirmasi oleh admin. Sisa pembayaran dapat dilunasi saat pesanan diambil atau diantar.`}
              </p>
            </div>
          )}
          <p aria-live="polite" className="text-sm text-red-700">{error}</p>
          <button type="submit" className="btn btn-primary w-full" disabled={busy || fileBusy || (segment === "student" && (!uploadId || !automaticAnalysis))}>
            {busy
              ? "Menyimpan pesanan…"
              : segment === "student" && !automaticAnalysis
                ? "Unggah file untuk menghitung harga"
                : estimate.subtotal >= 100_000
                  ? segment === "teacher"
                    ? estimate.subtotal >= 500_000
                      ? "Pesan Cetak Sekarang (DP 30%)"
                      : "Pesan Cetak Sekarang (Bebas DP)"
                    : "Pesan Cetak Sekarang (Wajib DP 50%)"
                  : "Pesan Cetak Sekarang"}
          </button>
        </>
      )}
    </form>
  );
}
