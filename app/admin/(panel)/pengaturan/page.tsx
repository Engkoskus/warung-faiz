import { Trash2 } from "lucide-react";
import { getStoreSettings } from "@/lib/data/catalog";
import { cleanupStorageAction, saveSettingsAction } from "@/app/admin/actions";
import { cleanupStorage } from "@/lib/storage-maintenance";
import { Banner, PageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pengaturan" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] ?? "" : v ?? "");

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = await searchParams;
  const ok = one(search.ok);
  const error = one(search.error);
  const settings = await getStoreSettings();
  const cleanupPreview = await cleanupStorage({ apply: false, graceHours: 24 });
  const cleanupCount = cleanupPreview.actions.filter(
    (action) => !action.startsWith("PERINGATAN")
  ).length;

  return (
    <div>
      <PageHeader
        title="Pengaturan toko"
        description="Informasi publik, kontak, dan aturan transaksi."
      />
      <Banner ok={ok} error={error} />

      <form action={saveSettingsAction} className="space-y-4">
        <section className="admin-card p-4 sm:p-5">
          <h2 className="text-sm font-extrabold text-ink-900">Identitas toko</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="admin-label" htmlFor="store-name">Nama toko</label>
              <input id="store-name" name="storeName" className="admin-input" defaultValue={settings.storeName} required minLength={2} maxLength={80} />
            </div>
            <div>
              <label className="admin-label" htmlFor="store-wa">Nomor WhatsApp</label>
              <input id="store-wa" name="whatsapp" className="admin-input" defaultValue={settings.whatsapp} required maxLength={24} />
            </div>
            <div className="sm:col-span-2">
              <label className="admin-label" htmlFor="store-slogan">Slogan</label>
              <input id="store-slogan" name="slogan" className="admin-input" defaultValue={settings.slogan} required minLength={2} maxLength={160} />
            </div>
            <div className="sm:col-span-2">
              <label className="admin-label" htmlFor="store-announcement">Pengumuman header</label>
              <input id="store-announcement" name="announcement" className="admin-input" defaultValue={settings.announcement ?? ""} maxLength={300} placeholder="Contoh: Buka setiap hari 08.00–20.00." />
            </div>
          </div>
        </section>

        <section className="admin-card p-4 sm:p-5">
          <h2 className="text-sm font-extrabold text-ink-900">Banner promo ber-slide</h2>
          <p className="mt-1 text-xs text-ink-500">
            Tampil di beranda. Tulis satu promo per baris, maksimal 5 slide dan
            140 karakter per slide.
          </p>
          <div className="mt-3 grid gap-3">
            <div>
              <label className="admin-label" htmlFor="promo-banner-messages">
                Pesan promo
              </label>
              <textarea
                id="promo-banner-messages"
                name="promoBannerMessages"
                className="admin-input min-h-28"
                defaultValue={settings.promoBannerMessages ?? ""}
                maxLength={800}
                placeholder={"Diskon 10% untuk pesanan minggu ini!\nGratis ongkir untuk area tertentu."}
              />
            </div>
            <div>
              <label className="admin-label" htmlFor="promo-banner-link">
                Tautan tujuan (opsional)
              </label>
              <input
                id="promo-banner-link"
                name="promoBannerLink"
                className="admin-input"
                defaultValue={settings.promoBannerLink ?? ""}
                maxLength={500}
                placeholder="/katalog atau https://..."
              />
            </div>
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-ink-100 bg-ink-50 p-3">
              <input
                type="checkbox"
                name="promoBannerActive"
                className="mt-0.5 h-4 w-4 accent-brand-600"
                defaultChecked={settings.promoBannerActive}
              />
              <span>
                <span className="block text-xs font-bold text-ink-800">
                  Tampilkan banner promo
                </span>
                <span className="mt-0.5 block text-[0.68rem] text-ink-500">
                  Banner akan otomatis bergeser setiap beberapa detik.
                </span>
              </span>
            </label>
          </div>
        </section>

        <section className="admin-card p-4 sm:p-5">
          <h2 className="text-sm font-extrabold text-ink-900">Lokasi & jam buka</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="admin-label" htmlFor="store-address">Alamat</label>
              <textarea id="store-address" name="address" className="admin-input min-h-20" defaultValue={settings.address ?? ""} maxLength={300} />
            </div>
            <div>
              <label className="admin-label" htmlFor="store-hours">Jam operasional</label>
              <input id="store-hours" name="operationalHours" className="admin-input" defaultValue={settings.operationalHours ?? ""} maxLength={160} />
            </div>
            <div>
              <label className="admin-label" htmlFor="store-maps">URL peta</label>
              <input id="store-maps" name="mapsUrl" className="admin-input" defaultValue={settings.mapsUrl ?? ""} maxLength={500} placeholder="https://maps.google.com/…" />
            </div>
          </div>
        </section>

        <section className="admin-card p-4 sm:p-5">
          <h2 className="text-sm font-extrabold text-ink-900">Transaksi</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="admin-label" htmlFor="store-delivery">Ongkir default</label>
              <input id="store-delivery" name="deliveryFee" type="number" min={0} className="admin-input" defaultValue={settings.deliveryFee} />
              <p className="hint">Nominal yang ditambahkan untuk metode antar.</p>
            </div>
            <div>
              <label className="admin-label" htmlFor="store-min">Minimal belanja</label>
              <input id="store-min" name="minOrder" type="number" min={0} className="admin-input" defaultValue={settings.minOrder} />
            </div>
          </div>
        </section>

        <section className="admin-card p-4 sm:p-5">
          <h2 className="text-sm font-extrabold text-ink-900">Pembayaran manual</h2>
          <p className="mt-0.5 text-[0.65rem] text-ink-500">
            Data ini tidak ditampilkan otomatis ke pelanggan. Konfirmasi pembayaran tetap melalui WhatsApp.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="admin-label" htmlFor="store-bank">Nama bank</label>
              <input id="store-bank" name="bankName" className="admin-input" defaultValue={settings.bankName ?? ""} maxLength={80} />
            </div>
            <div>
              <label className="admin-label" htmlFor="store-account-number">Nomor rekening</label>
              <input id="store-account-number" name="bankAccountNumber" className="admin-input" defaultValue={settings.bankAccountNumber ?? ""} maxLength={60} />
            </div>
            <div>
              <label className="admin-label" htmlFor="store-account-name">Atas nama</label>
              <input id="store-account-name" name="bankAccountName" className="admin-input" defaultValue={settings.bankAccountName ?? ""} maxLength={100} />
            </div>
            <div>
              <label className="admin-label" htmlFor="store-qris">URL gambar QRIS</label>
              <input id="store-qris" name="qrisImageUrl" className="admin-input" defaultValue={settings.qrisImageUrl ?? ""} maxLength={500} />
            </div>
          </div>
        </section>

        <button type="submit" className="btn btn-primary">Simpan pengaturan</button>
      </form>

      <section className="admin-card mt-4 p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-ink-900">
          <Trash2 className="h-4 w-4 text-brand-600" /> Penyimpanan file
        </h2>
        <p className="mt-1 text-xs text-ink-500">
          File pelanggan dan gambar produk disimpan lokal di server. Pembersihan
          hanya menghapus file yang tidak lagi terhubung ke produk/pesanan dan
          sudah lebih lama dari 24 jam.
        </p>
        <div className="mt-3 grid gap-2 rounded-xl bg-ink-50 p-3 text-xs text-ink-600 sm:grid-cols-2">
          <p>
            File pelanggan: <code className="font-bold">Supabase Storage (order-files)</code>
          </p>
          <p>
            Gambar produk: <code className="font-bold">Supabase Storage (product-images)</code>
          </p>
          <p>
            File yatim siap dibersihkan:{" "}
            <strong className="text-ink-900">{cleanupCount}</strong>
          </p>
          {cleanupPreview.missingFiles > 0 && (
            <p className="font-semibold text-amber-700">
              Metadata tanpa file: {cleanupPreview.missingFiles}
            </p>
          )}
        </div>
        <form action={cleanupStorageAction} className="mt-3">
          <button
            type="submit"
            className="btn btn-outline btn-sm"
            disabled={cleanupCount === 0}
          >
            <Trash2 className="h-3.5 w-3.5" /> Bersihkan file yatim
          </button>
        </form>
      </section>
    </div>
  );
}
