import Link from "next/link";
import { ArrowUpRight, PackageX } from "lucide-react";
import type { Product } from "@/lib/types";
import { displayPrice, totalStock } from "@/lib/data/catalog";
import { formatIDR, safeImageUrl } from "@/lib/utils";
import { MotionTapCard } from "@/components/motion/home-motion";

export function ProductCard({ product }: { product: Product }) {
  const stock = totalStock(product);
  const price = displayPrice(product);
  const image = safeImageUrl(product.imageUrl);
  const discount =
    product.compareAtPrice && product.compareAtPrice > price
      ? Math.round(((product.compareAtPrice - price) / product.compareAtPrice) * 100)
      : 0;

  return (
    <MotionTapCard className="h-full">
      <Link
        href={`/katalog/${product.slug}`}
        className="group surface flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-soft active:shadow-none"
      >
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-50">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={product.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-brand-300">
            <PackageX className="h-10 w-10" />
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="chip bg-white/95 text-ink-700 shadow-sm">
            {product.kind === "printing" ? "Percetakan" : "Camilan"}
          </span>
          {discount > 0 && (
            <span className="chip chip-red shadow-sm">-{discount}%</span>
          )}
        </div>
        {stock <= 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink-950/45">
            <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-ink-800">
              Stok habis
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[0.68rem] font-bold uppercase tracking-wide text-brand-700">
          {product.categoryName ?? "Produk"}
        </p>
        <h3 className="mt-1 line-clamp-2 text-[0.95rem] font-extrabold leading-snug text-ink-900">
          {product.name}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-500">
          {product.description.replace(/^DEMO —\s*/, "")}
        </p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div>
            <p className="text-base font-extrabold text-ink-900">
              {formatIDR(price)}
              <span className="ml-1 text-[0.65rem] font-semibold text-ink-400">
                /{product.unit}
              </span>
            </p>
            {product.compareAtPrice && product.compareAtPrice > price && (
              <p className="text-[0.68rem] text-ink-400 line-through">
                {formatIDR(product.compareAtPrice)}
              </p>
            )}
            {product.variants.length > 0 && (
              <p className="mt-0.5 text-[0.65rem] font-semibold text-ink-400">
                {product.variants.length} varian
              </p>
            )}
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 transition group-hover:bg-brand-500 group-hover:text-white">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </div>
      </Link>
    </MotionTapCard>
  );
}
