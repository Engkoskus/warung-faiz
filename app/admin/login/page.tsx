import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { getCurrentAdmin } from "@/lib/auth";
import { loginAction } from "@/app/admin/actions";
import { Logo } from "@/components/brand/logo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Masuk Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const current = await getCurrentAdmin();
  if (current) redirect("/admin");

  const search = await searchParams;
  const error = Array.isArray(search.error) ? search.error[0] : search.error;

  return (
    <div className="flex min-h-dvh items-center justify-center bg-ink-950 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center">
          <div className="flex justify-center">
            <Logo inverted />
          </div>
          <h1 className="mt-6 font-display text-2xl font-semibold text-white">
            Masuk panel admin
          </h1>
          <p className="mt-1.5 text-xs text-ink-400">
            Kelola produk, pesanan, pembayaran, dan laporan WARUNG FAIZ.
          </p>
        </div>

        <form action={loginAction} className="mt-6 rounded-2xl border border-white/10 bg-white p-5 shadow-soft sm:p-6">
          {error && (
            <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}
          <div>
            <label className="label" htmlFor="admin-email">Email</label>
            <input
              id="admin-email"
              name="email"
              type="email"
              className="input"
              placeholder="email admin"
              required
              autoComplete="username"
              maxLength={120}
            />
          </div>
          <div className="mt-3">
            <label className="label" htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              name="password"
              type="password"
              className="input"
              placeholder="••••••••"
              required
              autoComplete="current-password"
              maxLength={200}
            />
          </div>
          <button type="submit" className="btn btn-primary mt-4 w-full">
            <LockKeyhole className="h-4 w-4" /> Masuk
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[0.65rem] text-ink-400">
            <ShieldCheck className="h-3 w-3" /> Sesi aman, cookie HttpOnly.
          </p>
        </form>

        <div className="mt-4 flex justify-center">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-400 hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke toko
          </Link>
        </div>
      </div>
    </div>
  );
}
