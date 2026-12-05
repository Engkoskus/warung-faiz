import type { Metadata } from "next";
import { TrackForm } from "@/components/storefront/track-form";
import { LastOrderCard } from "@/components/storefront/last-order-card";

export const metadata: Metadata = {
  title: "Lacak Pesanan",
  description:
    "Lacak status pesanan WARUNG FAIZ menggunakan nomor pesanan dan nomor WhatsApp.",
};

export default function TrackPage() {
  return (
    <div className="container-page py-10 sm:py-16">
      <TrackForm />
      <LastOrderCard />
      <div className="mx-auto mt-5 max-w-xl rounded-xl border border-ink-100 bg-white p-4 text-[0.72rem] leading-relaxed text-ink-500">
        <p className="font-bold text-ink-700">Dimana nomor pesanan saya?</p>
        <p className="mt-1">
          Nomor pesanan ditampilkan setelah checkout berhasil dan juga dikirim
          otomatis melalui pesan WhatsApp. Formatnya seperti
          <strong className="text-ink-800"> WF-261202-ABCD</strong>. Jika Anda
          checkout di browser ini, nomor terakhir juga muncul otomatis di atas.
        </p>
        <p className="mt-2">
          Tidak menemukan nomornya? Hubungi admin dengan nama dan nomor WhatsApp
          yang dipakai saat checkout. Pesanan tetap tersimpan di panel admin
          meskipun Anda belum membuka WhatsApp.
        </p>
      </div>
    </div>
  );
}
