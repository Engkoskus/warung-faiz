"use client";

import { MAX_ORDER_QUANTITY } from "@/lib/constants";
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
import type {
  PrintAnalysis,
  PrintingSpec,
  Product,
  ProductVariant,
} from "@/lib/types";
import {
  invitationResponsesSchema,
  type DigitalInvitationConfig,
} from "@/lib/invitations/schema";
import { cn, formatIDR } from "@/lib/utils";
import { analyzePrintFile } from "@/lib/printing/analyze-file";
import {
  estimatePrintPrice,
  hasCompletePrintRates,
  MAX_PRINT_FILES,
} from "@/lib/printing/pricing";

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
  analysis: PrintAnalysis;
}

function optionLabel(value: string | undefined, fallback: string): string {
  return value && value.trim() ? value : fallback;
}

export function ProductDetailClient({
  product,
  printingOptions,
  invitationConfig,
}: {
  product: Product;
  printingOptions: PrintingOptions;
  invitationConfig?: DigitalInvitationConfig;
}) {
  const { addItem } = useCart();
  const fileInput = useRef<HTMLInputElement>(null);
  const requiresVariant = product.variants.length > 0;
  const isDigitalInvitation = product.kind === "digital_invitation";
  const [variant, setVariant] = useState<ProductVariant | null>(
    requiresVariant ? product.variants[0] : null
  );
  const [quantity, setQuantity] = useState(
    isDigitalInvitation ? 1 : Math.max(1, product.minOrder)
  );
  const [note, setNote] = useState("");
  const [customization, setCustomization] = useState<Record<string, string>>(
    () =>
      Object.fromEntries(
        (invitationConfig?.fields ?? []).map((field) => [field.key, ""])
      )
  );
  const [customizationError, setCustomizationError] = useState<string | null>(
    null
  );
  const [spec, setSpec] = useState<PrintingSpec>({
    paperSize: printingOptions.sizes?.[0] ?? "",
    material: printingOptions.materials?.[0] ?? "",
    colorMode: printingOptions.colors?.[0] ?? "",
    sides: printingOptions.sides?.[0] ?? "",
    finishing: printingOptions.finishings?.[0] ?? "",
    designNotes: "",
  });
  const [uploads, setUploads] = useState<UploadedState[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const stock = isDigitalInvitation ? 1 : variant ? variant.stock : product.stock;
  const unitPrice = product.price + (variant?.priceDelta ?? 0);
  const lineTotal = unitPrice * quantity;
  const maxQuantity = Math.floor(
    Math.min(stock, MAX_ORDER_QUANTITY) / Math.max(1, uploads.length)
  );
  const printRates = hasCompletePrintRates(variant?.printingPrices)
    ? variant.printingPrices
    : null;
  const displayedUnitPrice = printRates
    ? Math.min(
        printRates.blackWhite,
        printRates.lightColor,
        printRates.mediumColor,
        printRates.fullColor
      )
    : unitPrice;
  const estimatedTotal =
    uploads.length > 0
      ? uploads.reduce(
          (sum, file) =>
            sum +
            (printRates
              ? estimatePrintPrice(file.analysis, printRates)
              : unitPrice) *
              quantity,
          0
        )
      : lineTotal;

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

  async function onUpload(files: FileList | null) {
    const selectedFiles = Array.from(files ?? []);
    if (selectedFiles.length === 0) return;
    if (selectedFiles.length + uploads.length > MAX_PRINT_FILES) {
      setUploadError(`Maksimal ${MAX_PRINT_FILES} file per pesanan.`);
      return;
    }

    setUploadError(null);
    setUploading(true);
    const uploaded: UploadedState[] = [];
    const failures: string[] = [];
    try {
      for (const file of selectedFiles) {
        try {
          const analysis = await analyzePrintFile(file);
          const form = new FormData();
          form.append("file", file);
          const res = await fetch("/api/uploads", {
            method: "POST",
            body: form,
          });
          const data = (await res.json().catch(() => null)) as
            | { id: string; name: string; size: number; error?: string }
            | null;
          if (!res.ok || !data?.id) {
            throw new Error(data?.error ?? "Gagal mengunggah file.");
          }
          uploaded.push({
            id: data.id,
            name: data.name,
            size: data.size,
            analysis,
          });
        } catch (error) {
          failures.push(
            `${file.name}: ${
              error instanceof Error ? error.message : "Analisis file gagal."
            }`
          );
        }
      }
      setUploads((current) => [...current, ...uploaded]);
      if (uploaded.length > 0) {
        const nextCount = uploads.length + uploaded.length;
        const maxCopies = Math.floor(Math.min(stock, MAX_ORDER_QUANTITY) / nextCount);
        setQuantity((current) => Math.min(current, Math.max(1, maxCopies)));
      }
      if (failures.length > 0) {
        setUploadError(failures.join(" "));
      }
    } finally {
      setUploading(false);
    }
  }

  function addToCart() {
    if (isDigitalInvitation) {
      if (!invitationConfig) {
        setCustomizationError("Form undangan belum dikonfigurasi. Hubungi admin.");
        return;
      }
      const parsed = invitationResponsesSchema(
        invitationConfig.fields
      ).safeParse(customization);
      if (!parsed.success) {
        setCustomizationError(parsed.error.issues[0]?.message ?? "Periksa kembali data undangan.");
        return;
      }
    }
    if (requiresVariant && !variant) return;
    if (stock <= 0 || maxQuantity <= 0) return;
    const printingSpec: PrintingSpec | undefined = isPrinting
      ? {
          paperSize: spec.paperSize || undefined,
          material: spec.material || undefined,
          colorMode:
            uploads.length > 0 && printRates
              ? "Analisis otomatis"
              : spec.colorMode || undefined,
          sides: spec.sides || undefined,
          finishing: spec.finishing || undefined,
          designNotes: spec.designNotes?.trim() || undefined,
        }
      : undefined;
    const baseItem = {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      kind: product.kind,
      imageUrl: product.imageUrl,
      unit: product.unit,
      basePrice: product.price,
      quantity: Math.min(quantity, maxQuantity),
      variantId: variant?.id ?? null,
      variantName: variant?.name ?? null,
      printingSpec,
      customization: isDigitalInvitation ? customization : undefined,
      customizationLabels: isDigitalInvitation
        ? Object.fromEntries(
            (invitationConfig?.fields ?? []).map((field) => [
              field.key,
              field.label,
            ])
          )
        : undefined,
      note: note.trim() || undefined,
      stock,
      dpPolicy: (product.metadata?.dpPolicy === "always" || product.metadata?.dpPolicy === "none"
        ? product.metadata.dpPolicy
        : "default") as "default" | "always" | "none",
    };

    if (uploads.length > 0) {
      uploads.forEach((file) => {
        addItem({
          ...baseItem,
          unitPrice: printRates
            ? estimatePrintPrice(file.analysis, printRates)
            : unitPrice,
          uploadId: file.id,
          uploadName: file.name,
          printAnalysis: file.analysis,
        });
      });
    } else {
      addItem({
        ...baseItem,
        unitPrice,
        uploadId: null,
        uploadName: null,
      });
    }
    setAdded(true);
  }

  return (
    <div
      className={cn(
        "grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12",
        isDigitalInvitation && "digital-invitation-product"
      )}
    >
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
            isDigitalInvitation
              ? ["Proses digital", "Isi biodata undangan"]
              : ["Ambil / kirim", "Pilih saat checkout"],
          ].map(([title, sub]) => (
            <div
              key={title}
              className={cn(
                "rounded-xl border border-ink-100 bg-white p-3",
                isDigitalInvitation && "digital-invitation-benefit"
              )}
            >
              <p className="text-xs font-extrabold text-ink-800">{title}</p>
              <p className="mt-0.5 text-[0.65rem] text-ink-500">{sub}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p
          className={cn(
            "eyebrow",
            isDigitalInvitation && "digital-invitation-eyebrow"
          )}
        >
          {isDigitalInvitation
            ? "Undangan digital"
            : product.kind === "printing"
              ? "Percetakan"
              : "Camilan"}
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-ink-950 sm:text-4xl">
          {product.name}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-600">
          {product.description.replace(/^DEMO —\s*/, "")}
        </p>

        <div className="mt-5 flex flex-wrap items-end gap-3">
          <p
            className={cn(
              "text-2xl font-extrabold text-ink-950",
              isDigitalInvitation && "digital-invitation-price"
            )}
          >
            {formatIDR(displayedUnitPrice)}
            <span className="ml-1 text-xs font-semibold text-ink-400">
              /{printRates ? "halaman (mulai dari)" : product.unit}
            </span>
          </p>
          {!printRates && product.compareAtPrice && product.compareAtPrice > unitPrice && (
            <p className="pb-1 text-sm text-ink-400 line-through">
              {formatIDR(product.compareAtPrice)}
            </p>
          )}
          <span
            className={cn(
              "chip",
              stock > 0 ? "chip-green" : "chip-red",
              isDigitalInvitation && "digital-invitation-availability"
            )}
          >
            {isDigitalInvitation
              ? "Tersedia"
              : stock > 0
                ? `Stok ${stock}`
                : "Stok habis"}
          </span>
        </div>

        <div
          className={cn(
            "mt-6 space-y-5 rounded-2xl border border-ink-100 bg-white p-4 sm:p-5",
            isDigitalInvitation && "digital-invitation-form"
          )}
        >
          {isDigitalInvitation && (
            <div className="space-y-3">
              {invitationConfig?.demoUrl && (
                <a
                  href={invitationConfig.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline w-full digital-invitation-demo"
                >
                  Lihat demo undangan
                </a>
              )}
              {invitationConfig ? (
                <div className="space-y-3">
                  <div>
                    <p className="label">Data untuk undangan</p>
                    <p className="hint">
                      Isian ini akan diteruskan ke admin bersama pesanan Anda.
                    </p>
                  </div>
                  {invitationConfig.fields.map((field) => (
                    <Field
                      key={field.key}
                      label={`${field.label}${field.required ? " *" : ""}`}
                    >
                      {field.type === "textarea" ? (
                        <textarea
                          className="input min-h-20 resize-y"
                          value={customization[field.key] ?? ""}
                          maxLength={500}
                          required={field.required}
                          onChange={(event) => {
                            setCustomization((current) => ({
                              ...current,
                              [field.key]: event.target.value,
                            }));
                            setCustomizationError(null);
                            setAdded(false);
                          }}
                        />
                      ) : (
                        <input
                          className="input"
                          type={field.type}
                          value={customization[field.key] ?? ""}
                          maxLength={500}
                          required={field.required}
                          onChange={(event) => {
                            setCustomization((current) => ({
                              ...current,
                              [field.key]: event.target.value,
                            }));
                            setCustomizationError(null);
                            setAdded(false);
                          }}
                        />
                      )}
                    </Field>
                  ))}
                  {customizationError && (
                    <p className="text-xs font-semibold text-red-600">
                      {customizationError}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs font-semibold text-red-600">
                  Form undangan belum dikonfigurasi. Hubungi admin.
                </p>
              )}
            </div>
          )}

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
                      setQuantity((q) =>
                        Math.min(
                          q,
                          Math.max(
                            1,
                            Math.floor(
                              Math.min(isDigitalInvitation ? 1 : item.stock, MAX_ORDER_QUANTITY) /
                                Math.max(1, uploads.length)
                            )
                          )
                        )
                      );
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
                      {isDigitalInvitation
                        ? "Tersedia"
                        : item.stock > 0
                          ? `Stok ${item.stock}`
                          : "Habis"}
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
              {!printRates &&
                printingOptions.colors &&
                printingOptions.colors.length > 0 && (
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
              {printRates && (
                <p className="sm:col-span-2 rounded-lg bg-brand-50 px-3 py-2 text-[0.7rem] font-semibold text-brand-800">
                  Mode hitam-putih atau warna akan dianalisis otomatis dari file.
                </p>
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
              <p className="label">File untuk dicetak (opsional)</p>
              <div className="space-y-2">
                {uploads.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-emerald-900">
                        {file.name}
                      </p>
                      <p className="text-[0.65rem] text-emerald-700">
                        {(file.size / 1024 / 1024).toFixed(2)} MB ·{" "}
                        {file.analysis.pageCount} halaman
                      </p>
                      <p className="text-[0.62rem] text-emerald-700">
                        B/W {file.analysis.blackWhitePages} · ringan{" "}
                        {file.analysis.lightColorPages} · sedang{" "}
                        {file.analysis.mediumColorPages} · full{" "}
                        {file.analysis.fullColorPages}
                      </p>
                      {printRates && (
                        <p className="text-[0.62rem] font-semibold text-emerald-800">
                          Estimasi {formatIDR(estimatePrintPrice(file.analysis, printRates))} per file
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setUploads((current) =>
                          current.filter((item) => item.id !== file.id)
                        )
                      }
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-100"
                      aria-label={`Hapus ${file.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              {uploads.length < MAX_PRINT_FILES && (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-4 py-5 text-center transition hover:border-brand-300 hover:bg-brand-50">
                  {uploading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
                  ) : (
                    <UploadCloud className="h-5 w-5 text-brand-600" />
                  )}
                  <span className="text-xs font-bold text-ink-700">
                    {uploading ? "Menganalisis dan mengunggah..." : "Pilih file PDF atau foto"}
                  </span>
                  <span className="text-[0.65rem] text-ink-400">
                    Maksimal 10 MB per file · hingga {MAX_PRINT_FILES} file
                  </span>
                  <input
                    ref={fileInput}
                    type="file"
                    className="sr-only"
                    accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                    multiple
                    disabled={uploading}
                    onChange={(event) => {
                      void onUpload(event.target.files);
                      event.target.value = "";
                    }}
                  />
                </label>
              )}
              <p className="hint">
                Word, Excel, atau PowerPoint perlu disimpan sebagai PDF terlebih
                dahulu. Analisis warna adalah estimasi; admin tetap memeriksa harga.
              </p>
              {uploadError && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-red-600">
                  <AlertTriangle className="h-3.5 w-3.5" /> {uploadError}
                </p>
              )}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-end">
            {!isDigitalInvitation && (
              <div>
                <p className="label">
                  {uploads.length > 0 ? "Salinan per file" : "Jumlah"}
                </p>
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
                  className="w-20 border-x border-ink-100 py-2 text-center text-sm font-bold outline-none"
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
                  disabled={maxQuantity <= 0 || quantity >= maxQuantity}
                  aria-label="Tambah jumlah"
                >
                  <Plus className="h-4 w-4" />
                </button>
                </div>
              </div>
            )}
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
          {uploads.length > stock && (
            <p className="text-xs font-semibold text-red-600">
              Jumlah file melebihi stok layanan yang tersedia.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-4">
            <div>
              <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-ink-400">
                Subtotal
              </p>
              <p className="text-xl font-extrabold text-ink-950">
                {formatIDR(estimatedTotal)}
              </p>
              {isPrinting && (
                <p className="mt-0.5 text-[0.65rem] text-amber-700">
                  {uploads.length > 0 && !printRates
                    ? "Tarif per kelas warna belum diatur; admin akan menentukan estimasi."
                    : "Estimasi cetak dapat dikonfirmasi admin."}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={addToCart}
              disabled={
                stock <= 0 ||
                maxQuantity <= 0 ||
                uploading ||
                (isDigitalInvitation && !invitationConfig)
              }
              className={cn(
                "btn btn-primary min-w-44 flex-1 sm:flex-none",
                isDigitalInvitation && "digital-invitation-submit"
              )}
            >
              <ShoppingBag className="h-4 w-4" />
              {stock <= 0
                ? "Stok habis"
                : maxQuantity <= 0
                  ? "File melebihi stok"
                  : "Tambah ke keranjang"}
            </button>
          </div>

          {added && (
            <div
              className={cn(
                "flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-800",
                isDigitalInvitation && "digital-invitation-added"
              )}
            >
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
