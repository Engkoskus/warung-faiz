"use client";

import { useState } from "react";
import { Check, Copy, Download, X } from "lucide-react";

interface Bank {
  name: string | null;
  number: string;
  holder: string | null;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard tidak tersedia */
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="btn btn-outline !px-2.5 !py-1.5 !text-[0.68rem]"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Tersalin" : label}
    </button>
  );
}

export function QrisPayment({
  imageUrl,
  amount,
  amountLabel,
  orderNumber,
  bank,
}: {
  imageUrl: string;
  amount: number;
  amountLabel: string;
  orderNumber: string;
  bank: Bank | null;
}) {
  const [zoom, setZoom] = useState(false);

  return (
    <div className="space-y-2.5">
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-center">
        <p className="text-[0.68rem] font-bold text-amber-900">
          Masukkan nominal pembayaran
        </p>
        <p className="mt-0.5 text-xl font-extrabold text-ink-950">{amountLabel}</p>
        <div className="mt-1.5 flex justify-center">
          <CopyButton value={String(amount)} label="Salin nominal" />
        </div>
      </div>

      <div className="rounded-lg border border-ink-100 bg-white p-2.5 text-center">
        <p className="mb-1.5 text-[0.7rem] font-bold text-ink-700">
          QRIS E-Wallet / M-Banking
        </p>
        <button
          type="button"
          onClick={() => setZoom(true)}
          className="mx-auto block"
          aria-label="Perbesar QRIS"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="QRIS Warung Faiz"
            className="mx-auto max-h-64 w-auto rounded-md object-contain"
          />
        </button>
        <p className="mt-1 text-[0.62rem] text-ink-400">Ketuk gambar untuk memperbesar</p>
        <a
          href={imageUrl}
          download={`QRIS-Warung-Faiz-${orderNumber}.png`}
          className="btn btn-primary mt-2 w-full"
        >
          <Download className="h-4 w-4" /> Unduh QRIS
        </a>
      </div>

      <div className="rounded-lg border border-ink-100 bg-white p-2.5 text-[0.7rem] leading-relaxed text-ink-700">
        <p className="font-extrabold text-ink-900">Bayar dari HP yang sama</p>
        <ol className="mt-1 list-decimal space-y-0.5 pl-4">
          <li>Tekan <strong>Unduh QRIS</strong> (atau screenshot layar ini).</li>
          <li>Buka e-wallet atau m-banking, pilih <strong>Scan</strong>.</li>
          <li>Ketuk ikon <strong>galeri/foto</strong> di layar scan, pilih gambar QRIS.</li>
          <li>Masukkan nominal <strong>{amountLabel}</strong>, lalu bayar.</li>
          <li>Kembali ke halaman ini dan unggah bukti pembayaran.</li>
        </ol>
        <p className="mt-1.5 text-ink-500">
          Punya HP kedua? QRIS ini juga bisa dipindai langsung dari layar perangkat lain.
        </p>
      </div>

      {bank && (
        <details className="rounded-lg border border-ink-100 bg-white p-2.5 text-[0.7rem]">
          <summary className="cursor-pointer font-bold text-brand-700">
            Tidak bisa scan? Bayar via transfer bank
          </summary>
          <p className="mt-2 text-[0.68rem] font-bold text-ink-500">
            Transfer Rekening {bank.name ?? "Bank"}
          </p>
          <p className="mt-0.5 text-sm font-extrabold tracking-wide text-ink-900">
            {bank.number}
          </p>
          {bank.holder && <p className="text-ink-600">a.n. {bank.holder}</p>}
          <div className="mt-1.5">
            <CopyButton value={bank.number} label="Salin no. rekening" />
          </div>
        </details>
      )}

      {zoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setZoom(false)}
          role="dialog"
          aria-label="QRIS diperbesar"
        >
          <button
            type="button"
            className="absolute right-4 top-4 rounded-full bg-white p-2"
            onClick={() => setZoom(false)}
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="QRIS Warung Faiz diperbesar"
            className="max-h-full max-w-full rounded-lg bg-white object-contain p-2"
          />
        </div>
      )}
    </div>
  );
}
