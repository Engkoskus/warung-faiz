"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  Boxes,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Settings,
  ShoppingBag,
  Tags,
  Users,
  GraduationCap,
  Printer,
  TicketPercent,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/pesanan", label: "Pesanan", icon: ShoppingBag },
  { href: "/admin/pesanan-guru", label: "Pesanan Guru", icon: GraduationCap },
  { href: "/admin/pesanan-siswa", label: "Pesanan Siswa", icon: Printer },
  { href: "/admin/produk", label: "Produk", icon: Boxes },
  { href: "/admin/kategori", label: "Kategori", icon: Tags },
  { href: "/admin/pelanggan", label: "Pelanggan", icon: Users },
  { href: "/admin/mitra-guru", label: "Mitra Guru", icon: GraduationCap },
  { href: "/admin/tarif-cetak", label: "Tarif Cetak", icon: Printer },
  { href: "/admin/promo-cetak", label: "Promo Cetak", icon: TicketPercent },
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" width={36} height={36} className="h-full w-full rounded-xl" />
          </span>
          <span>
            <span className="block text-sm font-extrabold tracking-wide">
              WARUNG <span className="font-display italic text-brand-300">FAIZ</span>
            </span>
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
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all duration-150",
                active
                  ? "bg-brand-500 text-white shadow-sm"
                  : "text-ink-300 hover:bg-white/8 hover:text-white"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link
          href="/"
          target="_blank"
          className="mb-2 flex items-center gap-2 rounded-xl px-3 py-2 text-[0.7rem] font-semibold text-ink-300 transition hover:bg-white/5 hover:text-white"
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
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[0.65rem] font-bold text-ink-300 transition hover:bg-white/10 hover:text-white"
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

export function AdminMobileNav({ user }: { user?: { name: string; email: string; role: string } }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isReceiptPage = pathname.endsWith("/struk");

  const activeItem = NAV.find((item) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)
  ) ?? NAV[0];
  const ActiveIcon = activeItem.icon;

  return (
    <>
      {/* Top bar: logo + halaman aktif + tombol drawer */}
      <div
        className={cn(
          "sticky top-0 z-40 border-b border-ink-100 bg-white shadow-sm lg:hidden",
          isReceiptPage && "print:hidden"
        )}
      >
        <div className="flex items-center gap-2 px-3 py-2.5">
          {/* Logo kecil */}
          <Link
            href="/admin"
            className="flex items-center gap-2 shrink-0"
            aria-label="Dashboard admin Warung Faiz"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/icon-192.png" alt="" width={32} height={32} className="h-full w-full rounded-lg" />
            </span>
          </Link>

          {/* Halaman aktif */}
          <div className="flex flex-1 items-center gap-1.5 min-w-0">
            <ActiveIcon className="h-3.5 w-3.5 shrink-0 text-brand-600" />
            <span className="truncate text-sm font-bold text-ink-800">{activeItem.label}</span>
          </div>

          {/* Tombol buka menu drawer */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-ink-200 text-ink-600 transition active:scale-95"
            aria-label="Buka menu navigasi"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>

        {/* Scroll nav ringkas di bawah top bar */}
        <div className="no-scrollbar flex gap-1 overflow-x-auto border-t border-ink-50 px-2 pb-2 pt-1.5">
          {NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[0.7rem] font-bold transition-all active:scale-95",
                  active
                    ? "bg-brand-500 text-white shadow-sm"
                    : "bg-ink-50 text-ink-500 hover:bg-ink-100 hover:text-ink-700"
                )}
              >
                <item.icon className="h-3.5 w-3.5 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Drawer overlay */}
      {drawerOpen && (
        <div
          className={cn("fixed inset-0 z-50 lg:hidden", isReceiptPage && "print:hidden")}
          aria-modal="true"
          role="dialog"
          aria-label="Menu navigasi admin"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />

          {/* Drawer panel */}
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-ink-950 pb-safe">
            {/* Handle & header */}
            <div className="sticky top-0 flex items-center justify-between border-b border-white/10 bg-ink-950 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/icons/icon-192.png" alt="" width={32} height={32} className="h-full w-full rounded-lg" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-white">
                    WARUNG <span className="font-display italic text-brand-300">FAIZ</span>
                  </p>
                  <p className="text-[0.6rem] font-semibold uppercase tracking-widest text-ink-400">Panel Admin</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
                aria-label="Tutup menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Nav links */}
            <nav className="grid gap-1 p-4" aria-label="Menu navigasi">
              {NAV.map((item) => {
                const active = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-bold transition-all active:scale-[0.98]",
                      active
                        ? "bg-brand-500 text-white shadow-md"
                        : "text-ink-200 hover:bg-white/8 hover:text-white"
                    )}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    {item.label}
                    {active && <span className="ml-auto h-2 w-2 rounded-full bg-white/60" />}
                  </Link>
                );
              })}
            </nav>

            {/* Footer drawer: lihat toko + user + logout */}
            <div className="border-t border-white/10 p-4 space-y-2">
              <Link
                href="/"
                target="_blank"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-ink-300 transition hover:bg-white/5 hover:text-white"
              >
                <MessageSquareText className="h-5 w-5 shrink-0" />
                Lihat toko pelanggan
              </Link>

              <div className="rounded-2xl bg-white/5 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-500/20 text-brand-300 font-extrabold text-sm">
                    {user?.name?.[0]?.toUpperCase() ?? "A"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">{user?.name ?? "Admin"}</p>
                    <p className="truncate text-[0.65rem] text-ink-400">{user?.email ?? "Panel Warung Faiz"}</p>
                  </div>
                </div>
                <form action={logoutAction} className="mt-3">
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-500/15 px-4 py-3 text-sm font-bold text-red-300 transition hover:bg-red-500/25 active:scale-[0.98]"
                  >
                    <LogOut className="h-4 w-4" />
                    Keluar dari admin
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
