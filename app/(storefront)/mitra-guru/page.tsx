import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentTeacher } from "@/lib/auth/teacher-session";
import { TeacherOtpForm, TeacherRegistrationForm } from "@/components/teachers/teacher-access";

export const metadata: Metadata = {
  title: "Mitra Guru",
  description: "Daftar dan pesan layanan cetak sebagai Mitra Guru WARUNG FAIZ.",
};

export default async function TeacherPartnerPage() {
  const teacher = await getCurrentTeacher();
  return (
    <div className="container-page py-8 sm:py-12">
      <section className="rounded-3xl bg-ink-950 px-5 py-8 text-white sm:px-8 sm:py-10">
        <p className="eyebrow text-brand-300">Program pelanggan sekolah</p>
        <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">Mitra Guru WARUNG FAIZ</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-200">
          Pesan kebutuhan cetak pembelajaran dengan tarif mitra yang ditetapkan admin. Tarif khusus dan promo hanya berlaku bila sudah dikonfigurasi.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <a className="btn btn-primary" href="#daftar">Daftar Mitra Guru</a>
          {teacher && <Link className="btn btn-outline border-white/30 text-white hover:bg-white/10" href="/mitra-guru/dashboard">Buka dashboard</Link>}
        </div>
      </section>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div id="daftar"><TeacherRegistrationForm /></div>
        <TeacherOtpForm />
      </div>
      <section className="mt-6 rounded-2xl border border-ink-100 bg-white p-4 text-sm text-ink-600">
        <h2 className="font-extrabold text-ink-900">Keuntungan mitra</h2>
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          <li>• Riwayat dan pemesanan cetak dari dashboard.</li>
          <li>• Tarif khusus hanya setelah diatur admin.</li>
          <li>• Upload dokumen privat dan estimasi sebelum checkout.</li>
          <li>• Status pesanan menunggu konfirmasi admin.</li>
        </ul>
      </section>
    </div>
  );
}
