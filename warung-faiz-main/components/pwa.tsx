"use client";

import { useEffect, useState } from "react";
import { Download, Sparkles, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "warung-faiz-install-dismissed";

export function InstallPrompt() {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    const dismissed = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    if (dismissed && Date.now() - dismissed < 7 * 86_400_000) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setEvent(e as BeforeInstallPromptEvent);
      window.setTimeout(() => setVisible(true), 8000);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // abaikan
    }
  };

  const install = async () => {
    if (!event) return;
    setInstalling(true);
    try {
      await event.prompt();
      await event.userChoice;
    } finally {
      setInstalling(false);
      dismiss();
    }
  };

  if (!visible || !event) return null;

  return (
    <div className="fixed inset-x-3 bottom-20 z-40 mx-auto max-w-md animate-fade-up sm:bottom-5 sm:left-auto sm:right-5 sm:mx-0">
      <div className="flex items-start gap-3 rounded-2xl border border-brand-200 bg-white p-4 shadow-soft">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
          <Sparkles className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold text-ink-900">
            Pasang WARUNG FAIZ
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-500">
            Akses katalog lebih cepat dari layar utama. Opsional, tanpa paksaan.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={install}
              disabled={installing}
              className="btn btn-primary btn-sm"
            >
              <Download className="h-3.5 w-3.5" />
              {installing ? "Memasang..." : "Pasang"}
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="btn btn-ghost btn-sm"
            >
              Nanti saja
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup ajakan pasang aplikasi"
          className="rounded p-1 text-ink-400 hover:text-ink-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }
    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // PWA tetap dapat dipakai tanpa service worker.
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);
  return null;
}
