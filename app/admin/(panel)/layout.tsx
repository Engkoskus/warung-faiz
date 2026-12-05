import { requireAdmin } from "@/lib/auth";
import { AdminMobileNav, AdminNav } from "@/components/admin/admin-nav";
import { AdminPushSetup } from "@/components/admin/admin-push-setup";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireAdmin();
  return (
    <div className="min-h-dvh bg-ink-50 lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden bg-ink-950 lg:sticky lg:top-0 lg:block lg:h-dvh">
        <AdminNav user={{ name: user.name, email: user.email, role: user.role }} />
      </aside>
      <div className="min-w-0">
        <AdminMobileNav user={{ name: user.name, email: user.email, role: user.role }} />
        <main className="p-4 sm:p-6 lg:p-8">
          <AdminPushSetup />
          {children}
        </main>
      </div>
    </div>
  );
}
