"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Boxes,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Settings,
  ShoppingBag,
  Store,
  Tags,
  Users,
} from "lucide-react";
import { logoutAction } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/pesanan", label: "Pesanan", icon: ShoppingBag },
  { href: "/admin/produk", label: "Produk", icon: Boxes },
  { href: "/admin/kategori", label: "Kategori", icon: Tags },
  { href: "/admin/pelanggan", label: "Pelanggan", icon: Users },
  { href: "/admin/laporan", label: "Laporan", icon: BarChart3 },
  { href: "/admin/pengaturan", label: "Pengaturan", icon: Settings },
];

export function AdminNav({ user }: { user: { name: string; email: string; role: string } }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/10 px-4 py-5">
        <Link href="/admin" className="flex items-center gap-2.5 text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500">
            <Store className="h-4 w-4" />
          </span>
          <span>
            <span className="block text-sm font-extrabold tracking-wide">WARUNG FAIZ</span>
            <span className="block text-[0.62rem] font-semibold uppercase tracking-widest text-ink-400">
              Panel Admin
            </span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Navigasi admin">
        {NAV.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition",
                active
                  ? "bg-brand-500 text-white"
                  : "text-ink-300 hover:bg-white/5 hover:text-white"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link
          href="/"
          target="_blank"
          className="mb-2 flex items-center gap-2 rounded-xl px-3 py-2 text-[0.7rem] font-semibold text-ink-300 hover:bg-white/5 hover:text-white"
        >
          <MessageSquareText className="h-3.5 w-3.5" /> Lihat toko
        </Link>
        <div className="rounded-xl bg-white/5 px-3 py-2.5">
          <p className="truncate text-xs font-bold text-white">{user.name}</p>
          <p className="truncate text-[0.62rem] text-ink-400">{user.email}</p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[0.6rem] font-bold uppercase tracking-wide text-brand-300">
              {user.role}
            </span>
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex items-center gap-1 text-[0.65rem] font-bold text-ink-300 hover:text-white"
              >
                <LogOut className="h-3 w-3" /> Keluar
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminMobileNav() {
  const pathname = usePathname();
  return (
    <div className="sticky top-0 z-40 border-b border-ink-100 bg-white lg:hidden">
      <div className="no-scrollbar flex gap-1 overflow-x-auto px-2 py-2">
        {NAV.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.68rem] font-bold",
                active ? "bg-brand-50 text-brand-700" : "text-ink-500"
              )}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
