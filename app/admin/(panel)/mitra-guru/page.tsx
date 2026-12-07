import Link from "next/link";
import { getCurrentAdmin } from "@/lib/auth";
import { listTeacherPartners } from "@/lib/data/teachers";
import { Banner, PageHeader } from "@/components/admin/ui";
import { updateTeacherStatusAction } from "@/app/admin/print-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mitra Guru" };

const one = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] ?? "" : value ?? "";
const statusLabel = {
  pending: "Menunggu verifikasi",
  approved: "Disetujui",
  rejected: "Ditolak",
  suspended: "Ditangguhkan",
} as const;

export default async function TeacherPartnersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = await searchParams;
  const [partners, admin] = await Promise.all([
    listTeacherPartners(),
    getCurrentAdmin(),
  ]);
  return (
    <div>
      <PageHeader
        title="Manajemen Mitra Guru"
        description="Tinjau pendaftaran, verifikasi, atau ubah status mitra."
        action={<Link className="btn btn-outline btn-sm" href="/admin/pesanan?segment=teacher">Pesanan guru</Link>}
      />
      <Banner ok={one(search.ok)} error={one(search.error)} />
      <div className="space-y-3">
        {partners.map((partner) => (
          <article key={partner.id} className="admin-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-ink-950">{partner.fullName}</h2>
                <p className="mt-1 text-xs text-ink-600">
                  {partner.schoolName} · {partner.schoolLevel} · {partner.whatsapp}
                </p>
                <p className="mt-1 text-xs text-ink-500">{partner.schoolAddress}</p>
                <p className="mt-1 text-xs text-ink-500">
                  {[partner.subject, partner.email].filter(Boolean).join(" · ") || "Tidak ada info tambahan"}
                </p>
                <p className="mt-2 text-[0.68rem] font-bold uppercase text-brand-700">
                  Status: {statusLabel[partner.status]}
                </p>
              </div>
              <form action={updateTeacherStatusAction} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={partner.id} />
                <select className="admin-input w-auto" name="status" defaultValue={partner.status}>
                  <option value="pending">Menunggu verifikasi</option>
                  <option value="approved">Disetujui</option>
                  <option value="rejected">Ditolak</option>
                  <option value="suspended">Ditangguhkan</option>
                </select>
                <button className="btn btn-primary btn-sm">Simpan status</button>
              </form>
            </div>
            {admin?.user.role === "owner" && partner.status === "approved" && (
              <p className="mt-2 text-[0.65rem] text-ink-400">Guru dapat masuk melalui OTP WhatsApp setelah status disetujui.</p>
            )}
          </article>
        ))}
        {partners.length === 0 && <div className="admin-card p-8 text-center text-sm text-ink-500">Belum ada pendaftaran mitra.</div>}
      </div>
    </div>
  );
}
