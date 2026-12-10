import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  BadgeCheck,
  ClipboardList,
  Coffee,
  Mail,
  MapPin,
  MessageCircle,
  PackageCheck,
  Printer,
  ShieldCheck,
  Truck,
} from "lucide-react";
import {
  getCategories,
  getHomeProducts,
  getStoreSettings,
} from "@/lib/data/catalog";
import { ProductCard } from "@/components/storefront/product-card";
import { PromoBanner } from "@/components/storefront/promo-banner";
import {
  HeroAccentWord,
  HeroSection,
  ContentBlock,
  FeatureTile,
  StepsSection,
} from "@/components/storefront/home-sections";
import { formatIDR, normalizeWhatsapp } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Beranda",
  description:
    "Pesan layanan percetakan dan camilan di WARUNG FAIZ. Lihat katalog, checkout tanpa akun, lalu konfirmasi lewat WhatsApp.",
};

const STEPS = [
  ["Pilih produk", "Jelajahi katalog percetakan atau camilan.", ClipboardList],
  ["Checkout", "Isi data, pilih ambil sendiri atau kurir.", PackageCheck],
  ["Konfirmasi WhatsApp", "Pesanan tersimpan, lalu konfirmasi ke admin.", MessageCircle],
];

export default async function HomePage() {
  const [categories, homeProducts, settings] = await Promise.all([
    getCategories(),
    getHomeProducts(),
    getStoreSettings(),
  ]);
  const { featured, printing, snacks, invitations } = homeProducts;

  const highlights =
    featured.length >= 4
      ? featured.slice(0, 8)
      : [
          ...featured,
          ...[...printing, ...snacks, ...invitations].filter(
            (p) => !featured.some((f) => f.id === p.id)
          ),
        ].slice(0, 8);

  const printingCategories = categories.filter((c) => c.kind === "printing");
  const snackCategories = categories.filter((c) => c.kind === "snack");
  const whatsapp = normalizeWhatsapp(settings.whatsapp);
  const waLink = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    "Halo WARUNG FAIZ, saya ingin bertanya."
  )}`;

  return (
    <div>
      <section className="container-page pt-5 sm:pt-7">
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/mitra-guru" className="rounded-2xl border border-brand-200 bg-brand-50 p-5 transition hover:border-brand-400">
            <span className="text-xs font-extrabold uppercase tracking-wide text-brand-700">Untuk pendidik</span>
            <h2 className="mt-1 text-lg font-extrabold text-ink-950">Program Mitra Guru</h2>
            <p className="mt-1 text-sm text-ink-600">Daftar dan kelola pesanan cetak pembelajaran.</p>
            <span className="btn btn-primary btn-sm mt-3">Daftar Mitra Guru</span>
          </Link>
          <Link href="/cetak-siswa" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 transition hover:border-amber-400">
            <span className="text-xs font-extrabold uppercase tracking-wide text-amber-700">Untuk pelajar</span>
            <h2 className="mt-1 text-lg font-extrabold text-ink-950">Cetak Khusus Siswa</h2>
            <p className="mt-1 text-sm text-ink-600">Hitung estimasi dan pesan cetak dari HP.</p>
            <span className="btn btn-outline btn-sm mt-3">Pesan Cetak Sekarang</span>
          </Link>
        </div>
      </section>

      <HeroSection>
        <div className="container-page relative pt-7 sm:pt-10">
          <section
            aria-labelledby="brand-identity-title"
            className="surface grid gap-4 rounded-[1.75rem] border-brand-100 bg-white/90 p-4 shadow-soft sm:p-5 lg:grid-cols-[1fr_auto] lg:items-center"
          >
            <div className="flex min-w-0 items-center gap-3.5 sm:gap-5">
              <span className="flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center rounded-full bg-brand-100 p-1 ring-4 ring-brand-50 sm:h-20 sm:w-20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icons/icon-192.png"
                  alt="Maskot Warung Faiz"
                  width={72}
                  height={72}
                  className="h-full w-full rounded-full object-cover"
                />
              </span>
              <div className="min-w-0">
                <span className="inline-flex rounded-full bg-[#a83b00] px-2.5 py-1 text-[0.58rem] font-extrabold uppercase tracking-wider text-white">
                  Warung serba bisa
                </span>
                <h1
                  id="brand-identity-title"
                  className="mt-1 flex flex-wrap items-baseline gap-1.5 text-2xl leading-none sm:text-3xl"
                >
                  <span className="font-sans font-extrabold tracking-tight text-ink-950">
                    WARUNG
                  </span>
                  <span className="-rotate-3 font-brand-script text-4xl font-bold leading-none text-brand-500 sm:text-5xl">
                    FAIZ
                  </span>
                </h1>
                <p className="mt-1.5 flex items-center gap-1.5 text-[0.58rem] font-semibold uppercase tracking-[0.16em] text-ink-600 sm:text-[0.68rem] sm:tracking-[0.2em]">
                  <span aria-hidden="true" className="text-brand-500">✦</span>
                  Percetakan & Camilan
                  <span aria-hidden="true" className="text-brand-500">✦</span>
                </p>
              </div>
            </div>

            <div className="grid gap-2 min-[440px]:grid-cols-2">
              <Link
                href="/katalog?jenis=printing"
                className="btn min-h-11 rounded-xl bg-brand-500 px-4 text-center text-sm font-bold text-[#1b2232] transition hover:bg-brand-400"
              >
                <Printer aria-hidden="true" className="h-4 w-4 shrink-0" />
                Cetak Tugas/Dokumen
              </Link>
              <Link
                href="/katalog?jenis=snack"
                className="btn btn-outline min-h-11 rounded-xl px-4 text-center text-sm"
              >
                <Coffee aria-hidden="true" className="h-4 w-4 shrink-0 text-brand-600" />
                Pesan Camilan
              </Link>
            </div>
          </section>
        </div>

        {settings.promoBannerActive && (
          <PromoBanner
            messages={(settings.promoBannerMessages ?? "")
              .split(/\r?\n/)
              .map((message) => message.trim())
              .filter(Boolean)
              .slice(0, 5)}
            link={settings.promoBannerLink}
          />
        )}

        <div className="container-page relative grid gap-10 py-8 sm:py-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-16">
          <div>
            <h2 data-hero-item className="max-w-2xl font-display text-4xl font-semibold leading-[1.08] text-ink-950 sm:text-5xl lg:text-6xl">
              Cetak kebutuhan,{" "}
              <HeroAccentWord>ngemil favorit</HeroAccentWord>, satu
              tempat.
            </h2>
            <p data-hero-item className="mt-5 max-w-xl text-sm leading-relaxed text-ink-600 sm:text-base">
              WARUNG FAIZ melayani percetakan rumahan dan camilan pilihan.
              Pesan langsung dari HP, tanpa akun, lalu konfirmasi lewat
              WhatsApp. <strong className="text-ink-800">Pesan Mudah, Belanja Praktis.</strong>
            </p>
            <dl data-hero-item className="mt-8 grid max-w-lg grid-cols-3 gap-3">
              {[
                ["Tanpa akun", "Langsung pesan"],
                ["Pickup / kurir", "Pilih saat checkout"],
                ["Status jelas", "Lacak pesanan"],
              ].map(([title, sub]) => (
                <div key={title} className="rounded-xl border border-white bg-white/70 p-3 backdrop-blur">
                  <dt className="text-xs font-extrabold text-ink-900">{title}</dt>
                  <dd className="mt-0.5 text-[0.65rem] text-ink-500">{sub}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative">
            <div data-hero-card className="surface overflow-hidden rounded-[2rem] p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-warung.svg"
                alt="Ilustrasi WARUNG FAIZ"
                className="h-auto w-full rounded-[1.6rem]"
              />
            </div>
            <div data-hero-badge className="absolute -bottom-4 left-4 flex items-center gap-2.5 rounded-2xl border border-ink-100 bg-white px-3.5 py-2.5 shadow-soft sm:left-8">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <BadgeCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[0.7rem] font-extrabold text-ink-900">Konfirmasi via WhatsApp</p>
                <p className="text-[0.62rem] text-ink-500">Pesanan tercatat lebih dulu</p>
              </div>
            </div>
          </div>
        </div>
      </HeroSection>

      <section className="container-page py-10 sm:py-14">
        <ContentBlock className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="eyebrow">Kategori</span>
            <h2 className="mt-1 text-2xl font-extrabold text-ink-950 sm:text-3xl">
              Mau cetak atau ngemil hari ini?
            </h2>
          </div>
          <Link href="/katalog" className="btn btn-outline btn-sm">
            Semua produk <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </ContentBlock>

        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <FeatureTile>
            <Link
              href="/katalog?jenis=printing"
              className="group flex h-full items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 transition hover:border-brand-400"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500 text-white">
                <Printer className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-brand-900">Percetakan</p>
                <p className="text-[0.68rem] text-brand-700">
                  {printingCategories.length} kategori layanan
                </p>
              </div>
            </Link>
          </FeatureTile>
          <FeatureTile>
            <Link
              href="/katalog?jenis=digital_invitation"
              className="group flex h-full items-center gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-4 transition hover:border-violet-400"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600 text-white">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-violet-950">Undangan digital</p>
                <p className="text-[0.68rem] text-violet-700">Lihat demo & pesan</p>
              </div>
            </Link>
          </FeatureTile>
          <FeatureTile>
            <Link
              href="/katalog?jenis=snack"
              className="group flex h-full items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 transition hover:border-amber-400"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-white">
                <Coffee className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-amber-900">Camilan</p>
                <p className="text-[0.68rem] text-amber-700">
                  {snackCategories.length} kategori camilan
                </p>
              </div>
            </Link>
          </FeatureTile>
          <FeatureTile>
            <div className="flex h-full items-center gap-3 rounded-2xl border border-ink-100 bg-white p-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-100 text-ink-700">
                <Truck className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-ink-900">Ambil / kirim</p>
                <p className="text-[0.68rem] text-ink-500">Pilih saat checkout</p>
              </div>
            </div>
          </FeatureTile>
          <FeatureTile>
            <div className="flex h-full items-center gap-3 rounded-2xl border border-ink-100 bg-white p-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-ink-900">Tanpa aplikasi</p>
                <p className="text-[0.68rem] text-ink-500">Cukup browser & WhatsApp</p>
              </div>
            </div>
          </FeatureTile>
        </div>

        <ContentBlock className="mt-4 flex flex-wrap gap-2">
          {categories.slice(0, 10).map((category) => (
            <Link
              key={category.id}
              href={`/katalog?kategori=${category.slug}`}
              className="chip hover:bg-brand-100 hover:text-brand-800"
            >
              {category.name}
            </Link>
          ))}
        </ContentBlock>
      </section>

      {highlights.length > 0 && (
        <section className="container-page pb-10 sm:pb-14">
          <ContentBlock className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="eyebrow">Pilihan</span>
              <h2 className="mt-1 text-2xl font-extrabold text-ink-950 sm:text-3xl">
                Produk favorit pelanggan
              </h2>
            </div>
            <Link href="/katalog" className="text-xs font-extrabold text-brand-700 hover:underline">
              Lihat semua <ArrowRight className="inline h-3.5 w-3.5" />
            </Link>
          </ContentBlock>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {highlights.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      <StepsSection>
        <div className="grid gap-3 sm:grid-cols-3">
          {STEPS.map(([title, sub, Icon], index) => {
            const StepIcon = Icon as typeof ClipboardList;
            return (
              <div
                key={String(title)}
                data-step-card
                className="relative z-10 flex gap-3 rounded-2xl border border-ink-100/80 bg-cream p-4"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-sm font-extrabold text-white shadow-sm">
                  {index + 1}
                </span>
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-extrabold text-ink-900">
                    <StepIcon className="h-4 w-4 text-brand-600" /> {String(title)}
                  </p>
                  <p className="mt-1 text-[0.72rem] leading-relaxed text-ink-500">{String(sub)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </StepsSection>

      <section className="container-page py-10 sm:py-14">
        <div className="grid gap-6 lg:grid-cols-3">
          <ContentBlock className="surface overflow-hidden">
            <div className="flex items-center gap-2 border-b border-ink-100 px-4 py-3">
              <Printer className="h-4 w-4 text-brand-600" />
              <h2 className="text-sm font-extrabold text-ink-900">Layanan percetakan</h2>
              <Link href="/katalog?jenis=printing" className="ml-auto text-[0.65rem] font-bold text-brand-700 hover:underline">
                Semua
              </Link>
            </div>
            <ul className="divide-y divide-ink-50">
              {printing.map((product) => (
                <li key={product.id}>
                  <Link href={`/katalog/${product.slug}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-brand-50">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <Printer className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-ink-800">{product.name}</span>
                      <span className="block text-[0.65rem] text-ink-400">{product.categoryName}</span>
                    </span>
                    <span className="text-xs font-extrabold text-ink-700">{formatIDR(product.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </ContentBlock>

          <ContentBlock className="surface overflow-hidden">
            <div className="flex items-center gap-2 border-b border-ink-100 px-4 py-3">
              <Mail className="h-4 w-4 text-violet-600" />
              <h2 className="text-sm font-extrabold text-ink-900">Undangan digital</h2>
              <Link href="/katalog?jenis=digital_invitation" className="ml-auto text-[0.65rem] font-bold text-brand-700 hover:underline">
                Semua
              </Link>
            </div>
            <ul className="divide-y divide-ink-50">
              {invitations.map((product) => (
                <li key={product.id}>
                  <Link href={`/katalog/${product.slug}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-violet-50">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                      <Mail className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-ink-800">{product.name}</span>
                      <span className="block text-[0.65rem] text-ink-400">{product.categoryName}</span>
                    </span>
                    <span className="text-xs font-extrabold text-ink-700">{formatIDR(product.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </ContentBlock>

          <ContentBlock className="surface overflow-hidden">
            <div className="flex items-center gap-2 border-b border-ink-100 px-4 py-3">
              <Coffee className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-extrabold text-ink-900">Camilan pilihan</h2>
              <Link href="/katalog?jenis=snack" className="ml-auto text-[0.65rem] font-bold text-brand-700 hover:underline">
                Semua
              </Link>
            </div>
            <ul className="divide-y divide-ink-50">
              {snacks.map((product) => (
                <li key={product.id}>
                  <Link href={`/katalog/${product.slug}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-amber-50">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                      <Coffee className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-ink-800">{product.name}</span>
                      <span className="block text-[0.65rem] text-ink-400">{product.categoryName}</span>
                    </span>
                    <span className="text-xs font-extrabold text-ink-700">{formatIDR(product.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </ContentBlock>
        </div>
      </section>

      <section className="container-page pb-12">
        <ContentBlock className="relative overflow-hidden rounded-[2rem] bg-ink-950 px-5 py-10 text-center text-white sm:px-10 sm:py-12">
          <div className="noise-bg absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="relative mx-auto max-w-2xl">
            <MapPin className="mx-auto h-7 w-7 text-brand-400" />
            <h2 className="mt-3 font-display text-2xl font-semibold sm:text-3xl">
              Siap pesan? Kami siap bantu.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-300">
              Pilih produk, isi data, dan kirim pesanan. Untuk pertanyaan cepat,
              hubungi kami langsung melalui WhatsApp.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Link href="/katalog" className="btn btn-primary">
                Mulai belanja <ArrowRight className="h-4 w-4" />
              </Link>
              <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-wa">
                <MessageCircle className="h-4 w-4" /> WhatsApp toko
              </a>
            </div>
          </div>
        </ContentBlock>
      </section>
    </div>
  );
}
