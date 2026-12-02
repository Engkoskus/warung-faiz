import Link from "next/link";
import {
  ArrowUpRight,
  Clock3,
  LockKeyhole,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import type { StoreSettings } from "@/lib/types";
import { normalizeWhatsapp } from "@/lib/utils";

export function Footer({ settings }: { settings: StoreSettings }) {
  const waLink = `https://wa.me/${normalizeWhatsapp(settings.whatsapp)}?text=${encodeURIComponent(
    "Halo WARUNG FAIZ, saya ingin bertanya."
  )}`;

  return (
    <footer className="mt-16 border-t border-ink-100 bg-ink-950 text-ink-200">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.3fr_1fr_1fr] lg:py-16">
        <div>
          <Logo inverted />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-300">
            {settings.slogan} Percetakan rumahan dan camilan pilihan, dipesan
            tanpa aplikasi dan dikonfirmasi langsung lewat WhatsApp.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[0.7rem] font-semibold text-ink-200">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Tanpa akun
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[0.7rem] font-semibold text-ink-200">
              <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
              Konfirmasi WhatsApp
            </span>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-ink-400">
            Jelajahi
          </h3>
          <ul className="mt-4 grid gap-2.5 text-sm">
            {[
              ["/katalog", "Semua produk"],
              ["/katalog?jenis=printing", "Layanan percetakan"],
              ["/katalog?jenis=snack", "Camilan"],
              ["/lacak", "Lacak pesanan"],
              ["/keranjang", "Keranjang"],
              ["/kontak", "Kontak & bantuan"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link
                  href={href}
                  className="text-ink-300 transition hover:text-white"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-ink-400">
            Hubungi Kami
          </h3>
          <ul className="mt-4 grid gap-3 text-sm text-ink-300">
            <li>
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2.5 transition hover:text-white"
              >
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  WhatsApp
                  <span className="mt-0.5 block text-xs text-ink-400">
                    {settings.whatsapp}
                  </span>
                </span>
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
              <span>
                {settings.address ? (
                  settings.address
                ) : (
                  <>
                    Lokasi toko
                    <span className="mt-0.5 block text-xs text-ink-400">
                      Konfirmasi alamat melalui WhatsApp.
                    </span>
                  </>
                )}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
              <span>
                {settings.operationalHours ? (
                  settings.operationalHours
                ) : (
                  <>
                    Jam operasional
                    <span className="mt-0.5 block text-xs text-ink-400">
                      Dikonfirmasi melalui WhatsApp.
                    </span>
                  </>
                )}
              </span>
            </li>
          </ul>
          <Link
            href="/admin/login"
            className="mt-6 inline-flex items-center gap-1.5 text-[0.7rem] font-semibold text-ink-500 transition hover:text-ink-200"
          >
            <LockKeyhole className="h-3 w-3" />
            Masuk admin
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-3 py-5 text-[0.7rem] text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {settings.storeName}. Semua hak
            dilindungi.
          </p>
          <p className="flex items-center gap-1.5">
            Pesan Mudah, Belanja Praktis.
            <ArrowUpRight className="h-3 w-3 text-brand-400" />
          </p>
        </div>
      </div>
    </footer>
  );
}
