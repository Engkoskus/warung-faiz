"use client";

import Link from "next/link";
import { useState } from "react";
import { ImageIcon, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { saveProductFormAction } from "@/app/admin/actions";
import type {
  Category,
  PrintRateTiers,
  Product,
  ProductKind,
} from "@/lib/types";
import {
  digitalInvitationConfigSchema,
  type InvitationFieldConfig,
  type InvitationFieldType,
} from "@/lib/invitations/schema";
import { safeImageUrl } from "@/lib/utils";

interface VariantRow {
  id?: string;
  name: string;
  variantType: string;
  priceDelta: number;
  printingPrices?: PrintRateTiers | null;
  stock: number;
  sku?: string;
  isActive: boolean;
}

const PRINT_RATE_FIELDS = [
  { key: "blackWhite", label: "Hitam putih" },
  { key: "lightColor", label: "Warna ringan" },
  { key: "mediumColor", label: "Warna sedang" },
  { key: "fullColor", label: "Full color" },
] satisfies Array<{ key: keyof PrintRateTiers; label: string }>;

const DEFAULT_INVITATION_FIELDS: InvitationFieldConfig[] = [
  { key: "nama_mempelai_pria", label: "Nama mempelai pria", type: "text", required: true },
  { key: "nama_mempelai_wanita", label: "Nama mempelai wanita", type: "text", required: true },
  { key: "tanggal_acara", label: "Tanggal acara", type: "date", required: true },
  { key: "lokasi_acara", label: "Lokasi acara", type: "textarea", required: true },
];

function initialInvitationConfig(product?: Product) {
  const parsed = digitalInvitationConfigSchema.safeParse(
    product?.metadata.digitalInvitation
  );
  return parsed.success
    ? parsed.data
    : { demoUrl: "", fields: DEFAULT_INVITATION_FIELDS };
}

function initialVariants(product?: Product): VariantRow[] {
  return (product?.variants ?? []).map((variant) => ({
    id: variant.id,
    name: variant.name,
    variantType: variant.variantType,
    priceDelta: variant.priceDelta,
    printingPrices: variant.printingPrices ?? null,
    stock: variant.stock,
    sku: variant.sku ?? "",
    isActive: variant.isActive,
  }));
}

export function ProductForm({
  product,
  categories,
}: {
  product?: Product;
  categories: Category[];
}) {
  const [kind, setKind] = useState(product?.kind ?? "snack");
  const [variants, setVariants] = useState<VariantRow[]>(initialVariants(product));
  const [invitationConfig, setInvitationConfig] = useState(() =>
    initialInvitationConfig(product)
  );
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? "");
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const previewImage = safeImageUrl(imageUrl);

  async function uploadImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setImageUploading(true);
    setImageError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/product-image", {
        method: "POST",
        body: form,
      });
      const data = (await res.json().catch(() => null)) as {
        url?: string;
        error?: string;
      } | null;
      if (!res.ok || !data?.url) {
        setImageError(data?.error ?? "Gagal mengunggah gambar.");
        return;
      }
      setImageUrl(data.url);
    } catch {
      setImageError("Tidak dapat mengunggah gambar. Periksa koneksi.");
    } finally {
      setImageUploading(false);
      event.target.value = "";
    }
  }

  function updateVariant(index: number, patch: Partial<VariantRow>) {
    setVariants((current) =>
      current.map((variant, i) => (i === index ? { ...variant, ...patch } : variant))
    );
  }

  function addVariant() {
    setVariants((current) => [
      ...current,
      {
        name: "",
        variantType: "Varian",
        priceDelta: 0,
        printingPrices:
          kind === "printing"
            ? { blackWhite: 0, lightColor: 0, mediumColor: 0, fullColor: 0 }
            : null,
        stock: 0,
        sku: "",
        isActive: true,
      },
    ]);
  }

  function addInvitationField() {
    setInvitationConfig((current) => ({
      ...current,
      fields: [
        ...current.fields,
        {
          key: `field_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          label: "",
          type: "text",
          required: false,
        },
      ],
    }));
  }

  function updateInvitationField(
    index: number,
    patch: Partial<InvitationFieldConfig>
  ) {
    setInvitationConfig((current) => ({
      ...current,
      fields: current.fields.map((field, fieldIndex) =>
        fieldIndex === index ? { ...field, ...patch } : field
      ),
    }));
  }

  function updateVariantPrice(
    index: number,
    key: keyof PrintRateTiers,
    value: number
  ) {
    setVariants((current) =>
      current.map((variant, i) =>
        i === index
          ? {
              ...variant,
              printingPrices: {
                blackWhite: 0,
                lightColor: 0,
                mediumColor: 0,
                fullColor: 0,
                ...variant.printingPrices,
                [key]: value,
              },
            }
          : variant
      )
    );
  }

  const filteredCategories = categories.filter((category) => category.kind === kind);

  return (
    <form action={saveProductFormAction} className="space-y-4">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="variantsJson" value={JSON.stringify(variants)} />
      <input
        type="hidden"
        name="invitationFieldsJson"
        value={JSON.stringify(invitationConfig.fields)}
      />

      <section className="admin-card p-4 sm:p-5">
        <h2 className="text-sm font-extrabold text-ink-900">Informasi produk</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="product-name">Nama produk</label>
            <input id="product-name" name="name" className="admin-input" defaultValue={product?.name ?? ""} required minLength={2} maxLength={120} />
          </div>
          <div>
            <label className="admin-label" htmlFor="product-slug">Slug</label>
            <input id="product-slug" name="slug" className="admin-input" defaultValue={product?.slug ?? ""} required pattern="[a-z0-9-]+" />
            <p className="hint">Huruf kecil, angka, dan tanda hubung.</p>
          </div>
          <div>
            <label className="admin-label" htmlFor="product-kind">Jenis</label>
            <select
              id="product-kind"
              name="kind"
              className="admin-input"
              value={kind}
              onChange={(e) => setKind(e.target.value as ProductKind)}
            >
              <option value="snack">Camilan</option>
              <option value="printing">Percetakan</option>
              <option value="digital_invitation">Undangan digital</option>
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="product-category">Kategori</label>
            <select id="product-category" name="categoryId" className="admin-input" defaultValue={product?.categoryId ?? ""} required>
              <option value="">Pilih kategori</option>
              {filteredCategories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="product-unit">Satuan</label>
            <input id="product-unit" name="unit" className="admin-input" defaultValue={product?.unit ?? "pcs"} required maxLength={20} />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="product-description">Deskripsi</label>
            <textarea id="product-description" name="description" className="admin-input min-h-24" defaultValue={product?.description ?? ""} required minLength={10} maxLength={3000} />
          </div>
          <div className="sm:col-span-2 rounded-xl border border-ink-100 p-3">
            <label className="admin-label" htmlFor="product-image">Gambar produk (disimpan lokal)</label>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-ink-100 bg-ink-50 text-ink-300">
                {previewImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={previewImage} alt="Pratinjau gambar produk" className="h-full w-full object-cover" />
                ) : (
                  <ImageIcon className="h-7 w-7" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <label className="btn btn-outline btn-sm inline-flex cursor-pointer">
                  {imageUploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {imageUploading ? "Mengunggah…" : "Pilih gambar"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={uploadImage}
                    disabled={imageUploading}
                  />
                </label>
                <input
                  id="product-image"
                  name="imageUrl"
                  className="admin-input"
                  value={imageUrl}
                  onChange={(event) => setImageUrl(event.target.value)}
                  placeholder="/images/products/contoh.svg atau /api/product-images/…"
                  maxLength={500}
                />
                <p className="hint">
                  JPG, PNG, atau WebP maksimal 5 MB. File disimpan di penyimpanan
                  lokal server, bukan Supabase Storage. URL manual juga tetap bisa
                  dipakai.
                </p>
                {imageError && <p className="text-[0.68rem] font-semibold text-red-600">{imageError}</p>}
              </div>
            </div>
          </div>
        </div>
      </section>

      {kind === "digital_invitation" && (
        <section className="admin-card space-y-3 p-4 sm:p-5">
          <div>
            <h2 className="text-sm font-extrabold text-ink-900">
              Demo & form biodata
            </h2>
            <p className="hint">
              Tautan demo ditampilkan di halaman produk. Kolom di bawah menjadi
              form yang wajib/opsional diisi pelanggan sebelum masuk keranjang.
            </p>
          </div>
          <div>
            <label className="admin-label" htmlFor="invitation-demo-url">
              Link demo undangan
            </label>
            <input
              id="invitation-demo-url"
              name="invitationDemoUrl"
              type="url"
              className="admin-input"
              value={invitationConfig.demoUrl}
              onChange={(event) =>
                setInvitationConfig((current) => ({
                  ...current,
                  demoUrl: event.target.value,
                }))
              }
              placeholder="https://contoh-undangan.com/demo"
              maxLength={500}
              required
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="admin-label">Kolom biodata pelanggan</p>
              <p className="hint">Maksimal 30 kolom per template.</p>
            </div>
            <button
              type="button"
              onClick={addInvitationField}
              className="btn btn-outline btn-sm"
              disabled={invitationConfig.fields.length >= 30}
            >
              <Plus className="h-3.5 w-3.5" /> Tambah kolom
            </button>
          </div>
          <div className="space-y-2">
            {invitationConfig.fields.map((field, index) => (
              <div
                key={field.key}
                className="grid gap-2 rounded-xl border border-ink-100 p-3 sm:grid-cols-[1fr_1.2fr_0.8fr_auto_auto]"
              >
                <label className="text-[0.68rem] font-semibold text-ink-600">
                  ID kolom
                  <input
                    className="admin-input mt-1"
                    value={field.key}
                    onChange={(event) =>
                      updateInvitationField(index, { key: event.target.value })
                    }
                    pattern="[a-z][a-z0-9_]{0,39}"
                    maxLength={40}
                    required
                  />
                </label>
                <label className="text-[0.68rem] font-semibold text-ink-600">
                  Label untuk pelanggan
                  <input
                    className="admin-input mt-1"
                    value={field.label}
                    onChange={(event) =>
                      updateInvitationField(index, { label: event.target.value })
                    }
                    minLength={2}
                    maxLength={80}
                    required
                  />
                </label>
                <label className="text-[0.68rem] font-semibold text-ink-600">
                  Jenis input
                  <select
                    className="admin-input mt-1"
                    value={field.type}
                    onChange={(event) =>
                      updateInvitationField(index, {
                        type: event.target.value as InvitationFieldType,
                      })
                    }
                  >
                    <option value="text">Teks</option>
                    <option value="textarea">Teks panjang</option>
                    <option value="date">Tanggal</option>
                    <option value="time">Waktu</option>
                    <option value="email">Email</option>
                    <option value="tel">Nomor telepon</option>
                    <option value="url">Tautan</option>
                  </select>
                </label>
                <label className="flex items-center gap-1.5 text-[0.68rem] font-bold text-ink-600">
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(event) =>
                      updateInvitationField(index, {
                        required: event.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-brand-600"
                  />
                  Wajib
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setInvitationConfig((current) => ({
                      ...current,
                      fields: current.fields.filter(
                        (_, fieldIndex) => fieldIndex !== index
                      ),
                    }))
                  }
                  className="flex h-8 w-8 items-center justify-center self-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
                  aria-label={`Hapus kolom ${field.label || index + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="admin-card p-4 sm:p-5">
        <h2 className="text-sm font-extrabold text-ink-900">Harga & stok</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="admin-label" htmlFor="product-price">Harga jual</label>
            <input id="product-price" name="price" type="number" className="admin-input" defaultValue={product?.price ?? 0} min={0} required />
          </div>
          <div>
            <label className="admin-label" htmlFor="product-compare">Harga sebelum diskon</label>
            <input id="product-compare" name="compareAtPrice" type="number" className="admin-input" defaultValue={product?.compareAtPrice ?? ""} min={0} />
          </div>
          <div>
            <label className="admin-label" htmlFor="product-cost">Harga modal</label>
            <input id="product-cost" name="costPrice" type="number" className="admin-input" defaultValue={product?.costPrice ?? 0} min={0} />
          </div>
          <div>
            <label className="admin-label" htmlFor="product-stock">Stok</label>
            <input id="product-stock" name="stock" type="number" className="admin-input" defaultValue={product?.stock ?? 0} min={0} disabled={variants.length > 0 || kind === "digital_invitation"} />
            <p className="hint">
              {kind === "digital_invitation"
                ? "Produk digital tidak dibatasi stok."
                : variants.length > 0
                  ? "Stok dihitung dari varian."
                  : "Stok produk tanpa varian."}
            </p>
          </div>
          <div>
            <label className="admin-label" htmlFor="product-min">Minimal order</label>
            <input id="product-min" name="minOrder" type="number" className="admin-input" defaultValue={product?.minOrder ?? 1} min={1} />
          </div>
          <div>
            <label className="admin-label" htmlFor="product-sku">SKU</label>
            <input id="product-sku" name="sku" className="admin-input" defaultValue={product?.sku ?? ""} maxLength={60} />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="product-dp-policy">Pengaturan DP</label>
            <select
              id="product-dp-policy"
              name="dpPolicy"
              className="admin-input"
              defaultValue={
                product?.metadata?.dpPolicy === "always" || product?.metadata?.dpPolicy === "none"
                  ? product.metadata.dpPolicy
                  : "default"
              }
            >
              <option value="default">Ikuti aturan toko (Wajib DP 50% jika total ≥ Rp100.000)</option>
              <option value="always">Selalu wajib DP 50% (berapa pun nominalnya)</option>
              <option value="none">Bebas DP (boleh bayar di tempat / COD)</option>
            </select>
            <p className="hint">Atur apakah produk ini memerlukan DP saat pelanggan checkout.</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-xs font-bold text-ink-700">
            <input type="checkbox" name="isActive" defaultChecked={product?.isActive ?? true} className="h-4 w-4 accent-brand-600" />
            Aktif dijual
          </label>
          <label className="flex items-center gap-2 text-xs font-bold text-ink-700">
            <input type="checkbox" name="isFeatured" defaultChecked={product?.isFeatured ?? false} className="h-4 w-4 accent-brand-600" />
            Tampilkan sebagai favorit
          </label>
        </div>
      </section>

      <section className="admin-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-ink-900">Varian</h2>
            <p className="hint">
              Isi bila produk memiliki ukuran/rasa/bahan berbeda. Stok mengikuti varian.
              Untuk percetakan, atur harga per halaman pada setiap ukuran.
            </p>
          </div>
          <button type="button" onClick={addVariant} className="btn btn-outline btn-sm">
            <Plus className="h-3.5 w-3.5" /> Varian
          </button>
        </div>

        {variants.length === 0 ? (
          <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2.5 text-xs text-ink-500">
            Belum ada varian. Produk akan memakai stok tunggal.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {variants.map((variant, index) => (
              <div
                key={variant.id ?? `new-${index}`}
                className="rounded-xl border border-ink-100 p-3"
              >
                <div className="grid gap-2 sm:grid-cols-[1.2fr_1fr_0.8fr_0.8fr_auto_auto] sm:items-end">
                  <div>
                    <label className="admin-label">Nama</label>
                    <input className="admin-input" value={variant.name} onChange={(e) => updateVariant(index, { name: e.target.value })} required />
                  </div>
                  <div>
                    <label className="admin-label">Tipe</label>
                    <input className="admin-input" value={variant.variantType} onChange={(e) => updateVariant(index, { variantType: e.target.value })} />
                  </div>
                  <div>
                    <label className="admin-label">+Harga varian</label>
                    <input type="number" className="admin-input" value={variant.priceDelta} onChange={(e) => updateVariant(index, { priceDelta: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label className="admin-label">Stok</label>
                    <input type="number" min={0} className="admin-input" value={variant.stock} onChange={(e) => updateVariant(index, { stock: Number(e.target.value) })} />
                  </div>
                  <label className="flex items-center gap-1.5 pb-2 text-[0.68rem] font-bold text-ink-600">
                    <input type="checkbox" checked={variant.isActive} onChange={(e) => updateVariant(index, { isActive: e.target.checked })} className="h-4 w-4 accent-brand-600" />
                    Aktif
                  </label>
                  <button
                    type="button"
                    onClick={() => setVariants((current) => current.filter((_, i) => i !== index))}
                    className="mb-1 flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Hapus varian"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  {variant.id && <input type="hidden" value={variant.id} readOnly />}
                </div>
                {kind === "printing" && (
                  <div className="mt-3 border-t border-ink-100 pt-3">
                    <p className="admin-label">Tarif estimasi per halaman</p>
                    <p className="hint mb-2">
                      Isi keempat tarif dengan nilai di atas nol untuk
                      mengaktifkan hitung otomatis pada varian ini.
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {PRINT_RATE_FIELDS.map(({ key, label }) => {
                        return (
                          <label key={key} className="text-[0.68rem] font-semibold text-ink-600">
                            {label}
                            <input
                              type="number"
                              min={0}
                              max={100_000_000}
                              className="admin-input mt-1"
                              value={variant.printingPrices?.[key] ?? 0}
                              onChange={(event) =>
                                updateVariantPrice(
                                  index,
                                  key,
                                  Number(event.target.value)
                                )
                              }
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-primary" disabled={imageUploading}>
          {product ? "Simpan perubahan" : "Buat produk"}
        </button>
        <Link href="/admin/produk" className="btn btn-outline">
          Batal
        </Link>
      </div>
    </form>
  );
}
