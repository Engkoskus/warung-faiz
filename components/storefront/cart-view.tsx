"use client";

import { MAX_ORDER_QUANTITY } from "@/lib/constants";
import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import type { PrintingSpec } from "@/lib/types";
import { formatIDR, safeImageUrl } from "@/lib/utils";

function specText(spec: PrintingSpec | undefined): string {
  if (!spec) return "";
  return Object.entries(spec)
    .filter(
      ([key, value]) =>
        typeof value === "string" && value && key !== "designNotes"
    )
    .map(([, value]) => value)
    .join(" · ");
}

export function CartView({
  deliveryFee,
  minOrder,
}: {
  deliveryFee: number;
  minOrder: number;
}) {
  const { items, ready, subtotal, count, setQuantity, removeItem, setNote } =
    useCart();
  const hasPhysicalItems = items.some(
    (item) => item.kind !== "digital_invitation"
  );

  if (!ready) {
    return (
      <div className="surface p-8 text-center text-sm text-ink-500">
        Memuat keranjang…
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="surface mx-auto max-w-xl p-8 text-center sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-xl font-extrabold text-ink-950">
          Keranjang masih kosong
        </h2>
        <p className="mt-2 text-sm text-ink-500">
          Pilih produk yang Anda inginkan terlebih dahulu.
        </p>
        <Link href="/katalog" className="btn btn-primary mt-5">
          Jelajahi katalog <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="space-y-3">
        {items.map((item) => {
          const image = safeImageUrl(item.imageUrl);
          const spec = specText(item.printingSpec);
          return (
            <div key={item.key} className="surface p-3.5 sm:p-4">
              <div className="flex gap-3">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-brand-50 sm:h-24 sm:w-24">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={image}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-brand-300">
                      <ShoppingBag className="h-6 w-6" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/katalog/${item.slug}`}
                        className="line-clamp-2 text-sm font-extrabold text-ink-900 hover:text-brand-700"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 text-[0.7rem] text-ink-500">
                        {item.variantName ? `${item.variantName} · ` : ""}
                        {formatIDR(item.unitPrice)} /{" "}
                        {item.printAnalysis
                          ? `file (${item.printAnalysis.pageCount} hlm)`
                          : item.unit}
                      </p>
                      {spec && (
                        <p className="mt-0.5 line-clamp-1 text-[0.65rem] text-ink-400">
                          {spec}
                        </p>
                      )}
                      {item.uploadName && (
                        <p className="mt-0.5 truncate text-[0.65rem] font-semibold text-emerald-700">
                          File: {item.uploadName}
                        </p>
                      )}
                      {item.customization &&
                        Object.entries(item.customization).some(([, value]) =>
                          value.trim()
                        ) && (
                          <dl className="mt-1 space-y-0.5 text-[0.65rem] text-ink-500">
                            {Object.entries(item.customization)
                              .filter(([, value]) => value.trim())
                              .map(([key, value]) => (
                                <div key={key} className="break-words">
                                  <dt className="inline font-semibold">
                                    {item.customizationLabels?.[key] ??
                                      key.replace(/_/g, " ")}
                                    :{" "}
                                  </dt>
                                  <dd className="inline">{value}</dd>
                                </div>
                              ))}
                          </dl>
                        )}
                      {item.printAnalysis && (
                        <p className="mt-0.5 text-[0.62rem] text-ink-400">
                          Estimasi halaman: B/W {item.printAnalysis.blackWhitePages},
                          ringan {item.printAnalysis.lightColorPages}, sedang{" "}
                          {item.printAnalysis.mediumColorPages}, full{" "}
                          {item.printAnalysis.fullColorPages}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-400 transition hover:bg-red-50 hover:text-red-600 active:scale-90"
                      aria-label={`Hapus ${item.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    {item.kind === "digital_invitation" ? (
                      <p className="text-xs font-semibold text-ink-500">
                        1 undangan
                      </p>
                    ) : (
                    <div className="flex items-center rounded-xl border border-ink-200 bg-white">
                      <button
                        type="button"
                        className="flex h-10 w-10 items-center justify-center text-ink-600 transition active:scale-90 disabled:opacity-40"
                        onClick={() => setQuantity(item.key, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        aria-label="Kurangi jumlah"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        type="number"
                        className="w-16 border-x border-ink-100 py-2 text-center text-sm font-bold outline-none"
                        value={item.quantity}
                        min={1}
                        max={Math.max(1, Math.min(item.stock, MAX_ORDER_QUANTITY))}
                        onChange={(e) =>
                          setQuantity(item.key, Number(e.target.value))
                        }
                      />
                      <button
                        type="button"
                        className="flex h-10 w-10 items-center justify-center text-ink-600 transition active:scale-90 disabled:opacity-40"
                        onClick={() => setQuantity(item.key, item.quantity + 1)}
                        disabled={item.quantity >= Math.min(item.stock, MAX_ORDER_QUANTITY)}
                        aria-label="Tambah jumlah"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    )}
                    <p className="text-sm font-extrabold text-ink-950">
                      {formatIDR(item.unitPrice * item.quantity)}
                    </p>
                  </div>

                  <input
                    className="input mt-2.5 py-2 text-xs"
                    value={item.note ?? ""}
                    maxLength={300}
                    onChange={(e) => setNote(item.key, e.target.value)}
                    placeholder="Catatan item (opsional)"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <aside className="surface sticky top-24 p-4 sm:p-5 lg:top-28">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-ink-500">
          Ringkasan
        </h2>
        <dl className="mt-4 space-y-2.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-500">Jumlah item</dt>
            <dd className="font-bold text-ink-900">{count}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-500">Subtotal</dt>
            <dd className="font-bold text-ink-900">{formatIDR(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="flex items-center gap-1.5 text-ink-500">
              <Truck className="h-3.5 w-3.5" />{" "}
              {hasPhysicalItems ? "Ongkir kirim" : "Pengiriman"}
            </dt>
            <dd className="text-right font-semibold text-ink-700">
              {!hasPhysicalItems
                ? "Tidak diperlukan"
                : deliveryFee > 0
                  ? formatIDR(deliveryFee)
                  : "Dikonfirmasi admin"}
            </dd>
          </div>
          <div className="flex justify-between border-t border-ink-100 pt-3 text-base">
            <dt className="font-extrabold text-ink-950">Total estimasi</dt>
            <dd className="font-extrabold text-brand-700">{formatIDR(subtotal)}</dd>
          </div>
        </dl>

        {minOrder > 0 && subtotal < minOrder && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[0.7rem] font-semibold text-amber-800">
            Minimal belanja {formatIDR(minOrder)}.
          </p>
        )}

        <Link href="/checkout" className="btn btn-primary mt-4 w-full">
          Lanjut ke checkout <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/katalog" className="btn btn-ghost mt-1 w-full text-xs">
          Lanjut belanja
        </Link>
        <p className="mt-3 text-center text-[0.65rem] leading-relaxed text-ink-400">
          Pesanan dicatat lebih dulu, lalu Anda mengonfirmasi melalui WhatsApp.
          Status awal adalah menunggu konfirmasi.
        </p>
      </aside>
    </div>
  );
}
