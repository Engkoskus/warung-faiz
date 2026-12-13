import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck, Truck } from "lucide-react";
import { getProductBySlug, getProducts } from "@/lib/data/catalog";
import {
  ProductDetailClient,
  type PrintingOptions,
} from "@/components/storefront/product-detail";
import { ProductCard } from "@/components/storefront/product-card";
import { digitalInvitationConfigSchema } from "@/lib/invitations/schema";
import { PRODUCT_KIND_LABEL } from "@/lib/constants";

export const dynamic = "force-dynamic";

function strings(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const result = value.filter((item): item is string => typeof item === "string" && item.length > 0);
  return result.length ? result : undefined;
}

function printingOptionsFor(metadata: Record<string, unknown>): PrintingOptions {
  const raw = metadata.printing;
  if (!raw || typeof raw !== "object") return {};
  const printing = raw as Record<string, unknown>;
  return {
    sizes: strings(printing.sizes),
    materials: strings(printing.materials),
    colors: strings(printing.colors),
    sides: strings(printing.sides),
    finishings: strings(printing.finishings),
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Produk tidak ditemukan" };
  return {
    title: product.name,
    description: product.description.replace(/^DEMO —\s*/, "").slice(0, 160),
    openGraph: {
      title: product.name,
      description: product.description.replace(/^DEMO —\s*/, "").slice(0, 160),
      images: product.imageUrl ? [product.imageUrl] : undefined,
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const isDigitalInvitation = product.kind === "digital_invitation";
  const related = (await getProducts({ kind: product.kind, limit: 5 }))
    .filter((item) => item.id !== product.id)
    .slice(0, 4);
  const invitationConfig =
    isDigitalInvitation
      ? digitalInvitationConfigSchema.safeParse(
          product.metadata.digitalInvitation
        )
      : null;

  return (
    <div
      className={`container-page py-6 sm:py-10${
        isDigitalInvitation ? " digital-invitation-page" : ""
      }`}
    >
      <nav className="flex flex-wrap items-center gap-1 text-[0.7rem] font-semibold text-ink-400" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-700">Beranda</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/katalog" className="hover:text-brand-700">Katalog</Link>
        <ChevronRight className="h-3 w-3" />
        <Link
          href={`/katalog?jenis=${product.kind}`}
          className="hover:text-brand-700"
        >
          {PRODUCT_KIND_LABEL[product.kind]}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-ink-700">{product.name}</span>
      </nav>

      <div className="mt-4">
        <ProductDetailClient
          product={product}
          printingOptions={printingOptionsFor(product.metadata)}
          invitationConfig={
            invitationConfig?.success ? invitationConfig.data : undefined
          }
        />
      </div>

      <div
        className={`mt-6 grid gap-2 sm:grid-cols-3${
          isDigitalInvitation ? " digital-invitation-trust" : ""
        }`}
      >
        {(isDigitalInvitation
          ? [
              ["Pesanan tercatat", "Disimpan sebelum WhatsApp dibuka", ShieldCheck],
              ["Isi biodata", "Diteruskan ke admin untuk diproses", ShieldCheck],
              ["Konfirmasi admin", "Status awal menunggu konfirmasi", ShieldCheck],
            ]
          : [
          ["Pesanan tercatat", "Disimpan sebelum WhatsApp dibuka", ShieldCheck],
          ["Ambil atau kirim", "Ongkir dikonfirmasi sesuai lokasi", Truck],
          ["Konfirmasi admin", "Status awal menunggu konfirmasi", ShieldCheck],
            ]
        ).map(([title, sub, Icon]) => {
          const ItemIcon = Icon as typeof ShieldCheck;
          return (
            <div key={String(title)} className="flex items-start gap-2.5 rounded-xl border border-ink-100 bg-white p-3">
              <ItemIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <div>
                <p className="text-xs font-extrabold text-ink-800">{String(title)}</p>
                <p className="mt-0.5 text-[0.65rem] text-ink-500">{String(sub)}</p>
              </div>
            </div>
          );
        })}
      </div>

      {related.length > 0 && (
        <section className="mt-10">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-xl font-extrabold text-ink-950">
              Produk {PRODUCT_KIND_LABEL[product.kind].toLowerCase()} lainnya
            </h2>
            <Link
              href={`/katalog?jenis=${product.kind}`}
              className="text-xs font-bold text-brand-700 hover:underline"
            >
              Lihat semua
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
