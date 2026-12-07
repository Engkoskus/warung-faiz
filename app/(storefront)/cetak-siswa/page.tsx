import type { Metadata } from "next";
import { listPrintServiceRates } from "@/lib/data/print-services";
import { PrintServiceOrderForm } from "@/components/printing/service-order-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Layanan Cetak Siswa",
  description: "Pesan cetak tugas, makalah, materi pelajaran, dan dokumen sekolah.",
};

export default async function StudentPrintingPage() {
  const rates = await listPrintServiceRates("student");
  return (
    <div className="container-page py-8 sm:py-12">
      <section className="mb-6 rounded-3xl bg-gradient-to-br from-brand-50 to-white p-5 sm:p-8">
        <p className="eyebrow">Layanan khusus siswa</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink-950 sm:text-4xl">
          LAYANAN CETAK SISWA WARUNG FAIZ
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-600">
          Cetak tugas, makalah, materi pelajaran, dan kebutuhan sekolah tanpa harus antre lama. Upload dokumen, pilih layanan, dan pesan melalui WARUNG FAIZ.
        </p>
      </section>
      <PrintServiceOrderForm segment="student" initialRates={rates} />
    </div>
  );
}
