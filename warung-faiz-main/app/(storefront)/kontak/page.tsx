import type { Metadata } from "next";
import {
  Clock3,
  ExternalLink,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { getStoreSettings } from "@/lib/data/catalog";
import { normalizeWhatsapp } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kontak",
  description:
    "Hubungi WARUNG FAIZ melalui WhatsApp untuk pertanyaan percetakan, camilan, pembayaran, dan pengiriman.",
};

export default async function ContactPage() {
  const settings = await getStoreSettings();
  const wa = normalizeWhatsapp(settings.whatsapp);
  const waLink = `https://wa.me/${wa}?text=${encodeURIComponent(
    "Halo WARUNG FAIZ, saya ingin bertanya."
  )}`;

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl text-center">
        <span className="eyebrow">Kontak & bantuan</span>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink-950 sm:text-4xl">
          Ada yang bisa kami bantu?
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-ink-500">
          Untuk pertanyaan cepat tentang produk, harga cetak, pembayaran, atau
          pengiriman, hubungi kami langsung melalui WhatsApp.
        </p>
        <a
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-wa btn-lg mt-5"
        >
          <MessageCircle className="h-5 w-5" /> Chat {settings.storeName}
        </a>
      </div>

      <div className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-3">
        <div className="surface p-4">
          <MessageCircle className="h-5 w-5 text-emerald-600" />
          <p className="mt-2 text-sm font-extrabold text-ink-900">WhatsApp</p>
          <p className="mt-0.5 break-all text-xs text-ink-500">+{wa}</p>
        </div>
        <div className="surface p-4">
          <MapPin className="h-5 w-5 text-brand-600" />
          <p className="mt-2 text-sm font-extrabold text-ink-900">Lokasi toko</p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-500">
            {settings.address ?? "Konfirmasi alamat melalui WhatsApp."}
          </p>
          {settings.mapsUrl && (
            <a
              href={settings.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 text-[0.68rem] font-bold text-brand-700 hover:underline"
            >
              Buka peta <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
        <div className="surface p-4">
          <Clock3 className="h-5 w-5 text-brand-600" />
          <p className="mt-2 text-sm font-extrabold text-ink-900">Jam operasional</p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-500">
            {settings.operationalHours ?? "Dikonfirmasi melalui WhatsApp."}
          </p>
        </div>
      </div>

      <div className="surface mx-auto mt-6 max-w-3xl p-5">
        <p className="flex items-center gap-1.5 text-sm font-extrabold text-ink-900">
          <ShieldCheck className="h-4 w-4 text-emerald-600" /> Cara pesan
        </p>
        <ol className="mt-3 grid gap-2.5 text-xs leading-relaxed text-ink-600 sm:grid-cols-3">
          <li className="rounded-xl bg-cream p-3">
            <span className="font-extrabold text-brand-700">1.</span> Pilih produk
            di katalog dan tambahkan ke keranjang.
          </li>
          <li className="rounded-xl bg-cream p-3">
            <span className="font-extrabold text-brand-700">2.</span> Isi data
            checkout, pilih ambil sendiri atau kurir.
          </li>
          <li className="rounded-xl bg-cream p-3">
            <span className="font-extrabold text-brand-700">3.</span> Pesanan
            tersimpan, lalu konfirmasi lewat WhatsApp.
          </li>
        </ol>
      </div>
    </div>
  );
}
