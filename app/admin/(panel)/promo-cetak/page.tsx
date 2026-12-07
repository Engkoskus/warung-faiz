import { listPrintPromotions } from "@/lib/data/print-services";
import { Banner, PageHeader } from "@/components/admin/ui";
import { savePrintPromotionAction, togglePrintPromotionAction } from "@/app/admin/print-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Promo Cetak" };

const one = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] ?? "" : value ?? "";

export default async function PrintPromotionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = await searchParams;
  const promotions = await listPrintPromotions();
  return (
    <div>
      <PageHeader title="Pengaturan Promo Mitra" description="Promo tidak berjalan sampai admin mengaktifkannya." />
      <Banner ok={one(search.ok)} error={one(search.error)} />
      <form action={savePrintPromotionAction} className="admin-card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="admin-label">Nama promo<input className="admin-input mt-1" name="name" required maxLength={120} /></label>
        <label className="admin-label">Kode layanan (kosong = semua)
          <input className="admin-input mt-1" name="serviceCode" maxLength={60} pattern="[a-z0-9-]*" />
        </label>
        <label className="admin-label">Jenis diskon
          <select className="admin-input mt-1" name="discountType"><option value="fixed">Nominal rupiah</option><option value="percent">Persentase</option></select>
        </label>
        <label className="admin-label">Nilai diskon<input className="admin-input mt-1" type="number" name="discountValue" min={1} required /></label>
        <label className="admin-label">Minimal rangkap<input className="admin-input mt-1" type="number" name="minimumCopies" min={1} defaultValue={1} required /></label>
        <label className="admin-label">Mulai berlaku<input className="admin-input mt-1" type="datetime-local" name="validFrom" /></label>
        <label className="admin-label">Berakhir<input className="admin-input mt-1" type="datetime-local" name="validUntil" /></label>
        <label className="flex items-center gap-2 text-xs font-bold text-ink-700"><input type="checkbox" name="isActive" /> Langsung aktifkan</label>
        <div className="sm:col-span-2 lg:col-span-4"><button className="btn btn-primary btn-sm">Tambah promo</button></div>
      </form>
      <div className="space-y-2">
        {promotions.map((promo) => (
          <article key={String(promo.id)} className="admin-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-bold text-ink-900">{String(promo.name)}</p>
              <p className="text-xs text-ink-500">
                {promo.discountType === "percent" ? `${promo.discountValue}%` : `Rp${promo.discountValue}`} · minimum {String(promo.minimumCopies)} rangkap · {String(promo.serviceCode ?? "semua layanan")}
              </p>
              <p className="text-[0.65rem] text-ink-400">{String(promo.validFrom ?? "tanpa tanggal mulai")} — {String(promo.validUntil ?? "tanpa tanggal akhir")}</p>
            </div>
            <form action={togglePrintPromotionAction}>
              <input type="hidden" name="id" value={String(promo.id)} />
              <input type="hidden" name="active" value={String(!promo.isActive)} />
              <button className={promo.isActive ? "btn btn-outline btn-sm" : "btn btn-primary btn-sm"}>
                {promo.isActive ? "Nonaktifkan" : "Aktifkan"}
              </button>
            </form>
          </article>
        ))}
        {promotions.length === 0 && <div className="admin-card p-6 text-center text-xs text-ink-500">Belum ada promo.</div>}
      </div>
    </div>
  );
}
