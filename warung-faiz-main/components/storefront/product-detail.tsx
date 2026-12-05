"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import type { PrintingSpec, Product, ProductVariant } from "@/lib/types";
import { cn, formatIDR } from "@/lib/utils";

export interface PrintingOptions {
  sizes?: string[];
  materials?: string[];
  colors?: string[];
  sides?: string[];
  finishings?: string[];
}

interface UploadedState {
  id: string;
  name: string;
  size: number;
}

function optionLabel(value: string | undefined, fallback: string): string {
  return value && value.trim() ? value : fallback;
}

export function ProductDetailClient({
  product,
  printingOptions,
}: {
  product: Product;
  printingOptions: PrintingOptions;
}) {
  const { addItem } = useCart();
  const fileInput = useRef<HTMLInputElement>(null);
  const requiresVariant = product.variants.length > 0;
  const [variant, setVariant] = useState<ProductVariant | null>(
    requiresVariant ? product.variants[0] : null
  );
  const [quantity, setQuantity] = useState(Math.max(1, product.minOrder));
  const [note, setNote] = useState("");
  const [spec, setSpec] = useState<PrintingSpec>({
    paperSize: printingOptions.sizes?.[0] ?? "",
    material: printingOptions.materials?.[0] ?? "",
    colorMode: printingOptions.colors?.[0] ?? "",
    sides: printingOptions.sides?.[0] ?? "",
    finishing: printingOptions.finishings?.[0] ?? "",
    designNotes: "",
  });
  const [upload, setUpload] = useState<UploadedState | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const stock = variant ? variant.stock : product.stock;
  const unitPrice = product.price + (variant?.priceDelta ?? 0);
  const lineTotal = unitPrice * quantity;
  const maxQuantity = Math.min(stock, 99);

  const specSummary = useMemo(
    () =>
      [
        spec.paperSize,
        spec.material,
        spec.colorMode,
        spec.sides,
        spec.finishing,
      ]
        .filter(Boolean)
        .join(" · "),
    [spec]
  );

  const isPrinting = product.kind === "printing";

  function setSpecValue(key: keyof PrintingSpec, value: string) {
    setSpec((current) => ({ ...current, [key]: value }));
    setAdded(false);
  }

  async function onUpload(file: File | null) {
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const data = (await res.json().catch(() => null)) as
        | { id: string; name: string; size: number; error?: string }
        | null;
      if (!res.ok || !data?.id) {
        throw new Error(data?.error ?? "Gagal mengunggah file.");
      }
      setUpload({ id: data.id, name: data.name, size: data.size });
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Gagal mengunggah file."
      );
    } finally {
      setUploading(false);
    }
  }

  function addToCart() {
    if (requiresVariant && !variant) return;
    if (stock <= 0) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      kind: product.kind,
      imageUrl: product.imageUrl,
      unit: product.unit,
      basePrice: product.price,
      unitPrice,
      quantity: Math.min(quantity, maxQuantity),
      variantId: variant?.id ?? null,
      variantName: variant?.name ?? null,
      printingSpec: isPrinting
        ? Object.fromEntries(
            Object.entries({
              ...spec,
              designNotes: spec.designNotes?.trim() || undefined,
            }).filter(([, value]) => Boolean(value))
          )
        : undefined,
      uploadId: upload?.id ?? null,
      uploadName: upload?.name ?? null,
      note: note.trim() || undefined,
      stock,
    });
    setAdded(true);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
      <div>
        <div className="surface relative aspect-[4/3] overflow-hidden bg-brand-50">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-brand-300">
              <ShoppingBag className="h-12 w-12" />
            </div>
          )}
          <div className="absolute left-4 top-4 flex gap-2">
            <span className="chip bg-white/95 text-ink-700 shadow-sm">
              {product.categoryName ?? "Produk"}
            </span>
            {product.isFeatured && (
              <span className="chip chip-brand shadow-sm">Favorit</span>
            )}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          {[
            ["Tanpa akun", "Langsung pesan"],
            ["Konfirmasi", "Via WhatsApp"],
            ["Ambil / kirim", "Pilih saat checkout"],
          ].map(([title, sub]) => (
            <div key={title} className="rounded-xl border border-ink-100 bg-white p-3">
              <p className="text-xs font-extrabold text-ink-800">{title}</p>
              <p className="mt-0.5 text-[0.65rem] text-ink-500">{sub}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="eyebrow">{product.kind === "printing" ? "Percetakan" : "Camilan"}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-ink-950 sm:text-4xl">
          {product.name}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-600">
          {product.description.replace(/^DEMO —\s*/, "")}
        </p>

        <div className="mt-5 flex flex-wrap items-end gap-3">
          <p className="text-2xl font-extrabold text-ink-950">
            {formatIDR(unitPrice)}
            <span className="ml-1 text-xs font-semibold text-ink-400">
              /{product.unit}
            </span>
          </p>
          {product.compareAtPrice && product.compareAtPrice > unitPrice && (
            <p className="pb-1 text-sm text-ink-400 line-through">
              {formatIDR(product.compareAtPrice)}
            </p>
          )}
          <span
            className={cn(
              "chip",
              stock > 0 ? "chip-green" : "chip-red"
            )}
          >
            {stock > 0 ? `Stok ${stock}` : "Stok habis"}
          </span>
        </div>

        <div className="mt-6 space-y-5 rounded-2xl border border-ink-100 bg-white p-4 sm:p-5">
          {requiresVariant && (
            <div>
              <p className="label">
                {product.variants[0]?.variantType || "Varian"}
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setVariant(item);
                      setQuantity((q) => Math.min(q, Math.max(1, item.stock)));
                      setAdded(false);
                    }}
                    className={cn(
                      "rounded-xl border px-3 py-2 text-left text-xs font-bold transition",
                      variant?.id === item.id
                        ? "border-brand-400 bg-brand-50 text-brand-800"
                        : "border-ink-200 bg-white text-ink-600 hover:border-brand-200"
                    )}
                  >
                    {item.name}
                    {item.priceDelta !== 0 && (
                      <span className="ml-1 font-semibold text-ink-400">
                        {item.priceDelta > 0 ? "+" : ""}
                        {formatIDR(item.priceDelta)}
                      </span>
                    )}
                    <span className="mt-0.5 block text-[0.6rem] font-semibold text-ink-400">
                      {item.stock > 0 ? `Stok ${item.stock}` : "Habis"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {isPrinting && (
            <div className="grid gap-3 sm:grid-cols-2">
              {printingOptions.sizes && printingOptions.sizes.length > 0 && (
                <Field label="Ukuran">
                  <select
                    className="input"
                    value={spec.paperSize}
                    onChange={(e) => setSpecValue("paperSize", e.target.value)}
                  >
                    {printingOptions.sizes.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              {printingOptions.materials && printingOptions.materials.length > 0 && (
                <Field label="Bahan">
                  <select
                    className="input"
                    value={spec.material}
                    onChange={(e) => setSpecValue("material", e.target.value)}
                  >
                    {printingOptions.materials.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              {printingOptions.colors && printingOptions.colors.length > 0 && (
                <Field label="Warna">
                  <select
                    className="input"
                    value={spec.colorMode}
                    onChange={(e) => setSpecValue("colorMode", e.target.value)}
                  >
                    {printingOptions.colors.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              {printingOptions.sides && printingOptions.sides.length > 0 && (
                <Field label="Sisi cetak">
                  <select
                    className="input"
                    value={spec.sides}
                    onChange={(e) => setSpecValue("sides", e.target.value)}
                  >
                    {printingOptions.sides.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              {printingOptions.finishings && printingOptions.finishings.length > 0 && (
                <Field label="Finishing">
                  <select
                    className="input"
                    value={spec.finishing}
                    onChange={(e) => setSpecValue("finishing", e.target.value)}
                  >
                    {printingOptions.finishings.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              <div className="sm:col-span-2">
                <Field label="Catatan desain / instruksi cetak">
                  <textarea
                    className="input min-h-20 resize-y"
                    value={spec.designNotes ?? ""}
                    maxLength={500}
                    onChange={(e) => setSpecValue("designNotes", e.target.value)}
                    placeholder="Contoh: warna biru, teks depan-belakang, lipat tengah."
                  />
                </Field>
              </div>
            </div>
          )}

          {isPrinting && (
            <div>
              <p className="label">File desain / dokumen (opsional)</p>
              {upload ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-emerald-900">
                      {upload.name}
                    </p>
                    <p className="text-[0.65rem] text-emerald-700">
                      {(upload.size / 1024 / 1024).toFixed(2)} MB · terunggah
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUpload(null);
                      if (fileInput.current) fileInput.current.value = "";
                    }}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-100"
                    aria-label="Hapus file"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-5 text-center transition hover:border-brand-300 hover:bg-brand-50">
                  {uploading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
                  ) : (
                    <UploadCloud className="h-5 w-5 text-brand-600" />
                  )}
                  <span className="text-xs font-bold text-ink-700">
                    {uploading ? "Mengunggah..." : "Pilih file PDF, JPG, PNG, atau WebP"}
                  </span>
                  <span className="text-[0.65rem] text-ink-400">
                    Maksimal 10 MB
                  </span>
                  <input
                    ref={fileInput}
                    type="file"
                    className="sr-only"
                    accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={(e) => onUpload(e.target.files?.[0] ?? null)}
                  />
                </label>
              )}
              {uploadError && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-red-600">
                  <AlertTriangle className="h-3.5 w-3.5" /> {uploadError}
                </p>
              )}
              <p className="hint">
                Bisa juga mengirim file melalui WhatsApp setelah pesanan tercatat.
              </p>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-end">
            <div>
              <p className="label">Jumlah</p>
              <div className="flex items-center rounded-xl border border-ink-200 bg-white">
                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center text-ink-600 disabled:opacity-40"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Kurangi jumlah"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  className="w-14 border-x border-ink-100 py-2 text-center text-sm font-bold outline-none"
                  value={quantity}
                  min={1}
                  max={Math.max(1, maxQuantity)}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    if (Number.isFinite(next)) {
                      setQuantity(
                        Math.max(1, Math.min(Math.floor(next), Math.max(1, maxQuantity)))
                      );
                    }
                  }}
                />
                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center text-ink-600 disabled:opacity-40"
                  onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                  disabled={quantity >= maxQuantity}
                  aria-label="Tambah jumlah"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
            <Field label="Catatan item (opsional)">
              <input
                className="input"
                value={note}
                maxLength={300}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: ambil sore, warna ungu."
              />
            </Field>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-4">
            <div>
              <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-ink-400">
                Subtotal
              </p>
              <p className="text-xl font-extrabold text-ink-950">
                {formatIDR(lineTotal)}
              </p>
              {isPrinting && (
                <p className="mt-0.5 text-[0.65rem] text-amber-700">
                  Harga cetak dapat dikonfirmasi admin.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={addToCart}
              disabled={stock <= 0 || uploading}
              className="btn btn-primary min-w-44 flex-1 sm:flex-none"
            >
              <ShoppingBag className="h-4 w-4" />
              {stock <= 0 ? "Stok habis" : "Tambah ke keranjang"}
            </button>
          </div>

          {added && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              Ditambahkan ke keranjang.
              <Link href="/keranjang" className="ml-auto underline">
                Lihat keranjang
              </Link>
            </div>
          )}

          {specSummary && isPrinting && (
            <p className="text-[0.68rem] text-ink-400">
              Spesifikasi: {optionLabel(specSummary, "-")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="label">{label}</p>
      {children}
    </div>
  );
}
