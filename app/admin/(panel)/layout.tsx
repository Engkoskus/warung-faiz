import { requireAdmin } from "@/lib/auth";
import { AdminMobileNav, AdminNav } from "@/components/admin/admin-nav";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireAdmin();
  return (
    <div className="min-h-dvh w-full max-w-full bg-ink-50 lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden bg-ink-950 lg:sticky lg:top-0 lg:block lg:h-dvh">
        <AdminNav user={{ name: user.name, email: user.email, role: user.role }} />
      </aside>
      <div className="min-w-0 max-w-full">
        <AdminMobileNav user={{ name: user.name, email: user.email, role: user.role }} />
        <main className="w-full max-w-full p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
