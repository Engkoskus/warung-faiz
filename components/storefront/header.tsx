"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Home,
  Menu,
  MessageCircle,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "@/components/brand/logo";
import { useCart } from "@/components/cart/cart-provider";
import { cn, normalizeWhatsapp } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/katalog", label: "Katalog" },
  { href: "/katalog?jenis=printing", label: "Percetakan" },
  { href: "/katalog?jenis=snack", label: "Camilan" },
  { href: "/lacak", label: "Lacak Pesanan" },
  { href: "/kontak", label: "Kontak" },
];

export function Header({
  whatsapp,
  announcement,
}: {
  whatsapp: string;
  announcement?: string | null;
}) {
  const pathname = usePathname();
  const { count, ready } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => setMenuOpen(false), [pathname]);

  const waLink = `https://wa.me/${normalizeWhatsapp(whatsapp)}?text=${encodeURIComponent(
    "Halo WARUNG FAIZ, saya ingin bertanya tentang produk."
  )}`;

  const isActive = (href: string) => {
    const target = href.split("?")[0];
    if (target === "/") return pathname === "/";
    if (target === "/katalog" && href.includes("jenis=")) return false;
    return pathname.startsWith(target);
  };

  return (
    <>
      <div className="bg-ink-950 text-ink-100">
        <div className="container-page flex min-h-9 items-center justify-between gap-3 py-1.5 text-[0.68rem] font-medium">
          <p className="flex items-center gap-1.5 truncate">
            <MessageCircle className="h-3 w-3 shrink-0 text-brand-400" />
            <span className="truncate">
              {announcement ||
                "Pesan langsung via WhatsApp — tanpa perlu daftar akun."}
            </span>
          </p>
          <p className="hidden shrink-0 items-center gap-1.5 text-ink-300 sm:flex">
            <Store className="h-3 w-3 text-brand-400" />
            Percetakan & camilan sekitar Anda
          </p>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b border-ink-100/80 bg-white/90 backdrop-blur-xl">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Logo />

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
            {NAV.slice(0, 4).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-[0.82rem] font-semibold transition",
                  isActive(item.href)
                    ? "bg-brand-50 text-brand-700"
                    : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
                )}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/lacak"
              className={cn(
                "rounded-lg px-3 py-2 text-[0.82rem] font-semibold transition",
                isActive("/lacak")
                  ? "bg-brand-50 text-brand-700"
                  : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
              )}
            >
              Lacak
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-wa hidden h-9 px-3 text-xs sm:inline-flex"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
            <Link
              href="/keranjang"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-ink-200 bg-white text-ink-800 transition hover:border-brand-300 hover:text-brand-700"
              aria-label={`Keranjang belanja${count ? `, ${count} item` : ""}`}
            >
              <ShoppingBag className="h-5 w-5" />
              {mounted && ready && count > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1 text-[0.65rem] font-extrabold text-white shadow-sm">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </Link>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-ink-200 text-ink-800 transition-all active:scale-95 lg:hidden"
              aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X className="h-5 w-5 transition-transform" /> : <Menu className="h-5 w-5 transition-transform" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-ink-100 bg-white lg:hidden"
            >
              <nav className="container-page grid gap-1 py-4" aria-label="Navigasi seluler">
                {NAV.map((item, index) => (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: index * 0.03 }}
                  >
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-4 py-3.5 text-sm font-semibold transition-all active:scale-[0.98]",
                        isActive(item.href)
                          ? "bg-brand-50 text-brand-700"
                          : "text-ink-700 hover:bg-ink-50"
                      )}
                    >
                      {item.label}
                      <span aria-hidden="true" className="text-ink-300">
                        →
                      </span>
                    </Link>
                  </motion.div>
                ))}
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-wa mt-2 w-full"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat WhatsApp
                </a>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  const { count, ready } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const items = [
    { href: "/", label: "Beranda", icon: Home, exact: true },
    { href: "/katalog", label: "Katalog", icon: Store, exact: false },
    { href: "/keranjang", label: "Keranjang", icon: ShoppingBag, exact: false },
    { href: "/lacak", label: "Lacak", icon: MessageCircle, exact: false },
  ];

  return (
    <nav
      className="safe-bottom fixed inset-x-0 bottom-0 z-50 border-t border-ink-100 bg-white/95 px-2 pt-1.5 backdrop-blur-xl lg:hidden"
      aria-label="Navigasi bawah"
    >
      <div className="mx-auto flex max-w-md items-stretch justify-between">
        {items.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-2 py-1.5 text-[0.64rem] font-bold transition",
                active ? "text-brand-600" : "text-ink-500 hover:text-ink-800"
              )}
            >
              <span className="relative flex h-8 w-10 items-center justify-center rounded-xl">
                {active && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-brand-100"
                  />
                )}
                <motion.span
                  whileTap={{ scale: 0.88 }}
                  className="relative z-10 flex items-center justify-center"
                >
                  <item.icon className="h-[1.15rem] w-[1.15rem]" />
                </motion.span>
              </span>
              {item.label}
              {item.href === "/keranjang" && mounted && ready && count > 0 && (
                <span className="absolute right-1/2 top-0 flex h-4 min-w-4 translate-x-4 items-center justify-center rounded-full bg-brand-500 px-1 text-[0.55rem] font-extrabold text-white">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
