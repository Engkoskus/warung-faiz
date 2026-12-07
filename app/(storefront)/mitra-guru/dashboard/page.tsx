import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentTeacher } from "@/lib/auth/teacher-session";
import { listPrintServiceRates } from "@/lib/data/print-services";
import { listTeacherOrders } from "@/lib/data/teachers";
import { TeacherLogoutButton, TeacherProfileForm } from "@/components/teachers/teacher-access";
import { PrintServiceOrderForm } from "@/components/printing/service-order-form";
import { formatDateTime, formatIDR } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard Mitra Guru" };

export default async function TeacherDashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = await searchParams;
  const repeatOrderNumber = Array.isArray(search.ulang)
    ? search.ulang[0]
    : search.ulang;
  const teacher = await getCurrentTeacher();
  if (!teacher) redirect("/mitra-guru");
  const [rates, orders] = await Promise.all([
    listPrintServiceRates("teacher"),
    listTeacherOrders(teacher.id),
  ]);
  const previous = orders.find(
    (order) => String(order.orderNumber) === repeatOrderNumber
  );
  const prefill = previous
    ? {
        serviceCode: String(previous.serviceCode),
        paperType: String(previous.paperType),
        pageCount: Number(previous.pageCount),
        copies: Number(previous.copies),
        colorMode: previous.colorMode === "black_white"
          ? "black_white" as const
          : previous.colorMode === "mixed"
            ? "mixed" as const
            : "color" as const,
        sides: previous.sides === "duplex" ? "duplex" as const : "single" as const,
        finishing: Number(previous.finishing) > 0,
      }
    : undefined;
  return (
    <div className="container-page space-y-5 py-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Mitra Guru</p>
          <h1 className="mt-1 text-2xl font-extrabold text-ink-950">Halo, {teacher.fullName}</h1>
          <p className="mt-1 text-sm text-ink-500">{teacher.schoolName} · {teacher.schoolLevel}</p>
        </div>
        <TeacherLogoutButton />
      </header>
      <div className="grid gap-4 xl:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-4">
          <TeacherProfileForm initial={{
            fullName: teacher.fullName,
            schoolName: teacher.schoolName,
            schoolLevel: teacher.schoolLevel,
            schoolAddress: teacher.schoolAddress,
            subject: teacher.subject ?? "",
            email: teacher.email ?? "",
          }} />
          <section className="admin-card p-4">
            <h2 className="text-sm font-extrabold text-ink-900">Riwayat pesanan</h2>
            {orders.length === 0 ? <p className="mt-2 text-xs text-ink-500">Belum ada pesanan mitra.</p> : (
              <ul className="mt-2 divide-y divide-ink-100">
                {orders.map((order) => (
                  <li key={String(order.orderNumber)} className="flex flex-wrap items-center justify-between gap-3 py-2 text-xs">
                    <div>
                      <a className="font-bold text-brand-700 underline" href={`/pesanan/${encodeURIComponent(String(order.orderNumber))}?token=${encodeURIComponent(String(order.publicToken))}`}>{String(order.orderNumber)}</a>
                      <p className="text-ink-500">{formatDateTime(String(order.createdAt))} · {String(order.status)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="font-extrabold">{formatIDR(Number(order.total))}</p>
                      <a className="btn btn-outline btn-sm" href={`/mitra-guru/dashboard?ulang=${encodeURIComponent(String(order.orderNumber))}`}>Pesan ulang</a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <section>
          <h2 className="mb-3 text-lg font-extrabold text-ink-950">Pesan kebutuhan cetak</h2>
          <PrintServiceOrderForm segment="teacher" initialRates={rates} prefill={prefill} />
        </section>
      </div>
    </div>
  );
}
