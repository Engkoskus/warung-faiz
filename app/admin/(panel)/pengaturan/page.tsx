import { getStoreSettings } from "@/lib/data/catalog";
import { saveSettingsAction } from "@/app/admin/actions";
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
    </div>
  );
}
