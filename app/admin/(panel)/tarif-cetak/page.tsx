import { listPrintServiceRates } from "@/lib/data/print-services";
import { Banner, PageHeader } from "@/components/admin/ui";
import { savePrintRateAction } from "@/app/admin/print-actions";
import { formatIDR } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pengaturan Harga Cetak" };

const one = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] ?? "" : value ?? "";

export default async function PrintRatesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = await searchParams;
  const [studentRates, teacherRates] = await Promise.all([
    listPrintServiceRates("student", true),
    listPrintServiceRates("teacher", true),
  ]);
  const rates = [...studentRates, ...teacherRates];
  return (
    <div>
      <PageHeader title="Pengaturan Harga Cetak" description="Tarif dihitung per halaman dan rangkap; tarif mitra hanya berlaku untuk mitra disetujui." />
      <Banner ok={one(search.ok)} error={one(search.error)} />
      <section className="admin-card mb-4 p-4">
        <h2 className="text-sm font-extrabold text-ink-900">Tambah atau ubah tarif</h2>
        <form action={savePrintRateAction} className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="admin-label">Kategori pelanggan
            <select className="admin-input mt-1" name="segment"><option value="student">Siswa</option><option value="teacher">Mitra Guru</option></select>
          </label>
          <label className="admin-label">Kode layanan
            <input className="admin-input mt-1" name="serviceCode" placeholder="contoh: cetak-tugas" pattern="[a-z0-9-]+" required />
          </label>
          <label className="admin-label">Nama layanan
            <input className="admin-input mt-1" name="serviceName" required maxLength={120} />
          </label>
          <label className="admin-label">Jenis kertas
            <input className="admin-input mt-1" name="paperType" defaultValue="A4" required maxLength={40} />
          </label>
          {([
            ["blackWhiteSingle", "B/W satu sisi"],
            ["blackWhiteDuplex", "B/W bolak-balik"],
            ["colorSingle", "Warna satu sisi"],
            ["colorDuplex", "Warna bolak-balik"],
            ["finishingPrice", "Finishing per rangkap"],
            ["minimumCopies", "Minimal rangkap"],
          ] as const).map(([name, label]) => (
            <label key={name} className="admin-label">{label}
              <input className="admin-input mt-1" type="number" name={name} min={name === "minimumCopies" ? 1 : 0} defaultValue={name === "minimumCopies" ? 1 : 0} required />
            </label>
          ))}
          <label className="flex items-center gap-2 text-xs font-bold text-ink-700">
            <input type="checkbox" name="isActive" defaultChecked /> Tarif aktif
          </label>
          <div className="sm:col-span-2 lg:col-span-4">
            <button className="btn btn-primary btn-sm">Simpan tarif</button>
          </div>
        </form>
      </section>
      <section className="admin-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>Segmen</th><th>Layanan / kertas</th><th>B/W satu / bolak-balik</th><th>Warna satu / bolak-balik</th><th>Finishing</th><th>Status</th></tr></thead>
            <tbody>
              {rates.map((rate) => (
                <tr key={rate.id}>
                  <td>{rate.segment === "student" ? "Siswa" : "Mitra Guru"}</td>
                  <td>{rate.serviceName}<span className="block text-[0.65rem] text-ink-400">{rate.serviceCode} · {rate.paperType}</span></td>
                  <td>{formatIDR(rate.blackWhiteSingle)} / {formatIDR(rate.blackWhiteDuplex)}</td>
                  <td>{formatIDR(rate.colorSingle)} / {formatIDR(rate.colorDuplex)}</td>
                  <td>{formatIDR(rate.finishingPrice)}</td>
                  <td>{rate.isActive ? "Aktif" : "Nonaktif"}</td>
                </tr>
              ))}
              {rates.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-xs text-ink-500">Belum ada tarif. Tambahkan tarif untuk mengaktifkan kalkulator.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
