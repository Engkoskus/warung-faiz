"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, Loader2 } from "lucide-react";

interface PushSettings {
  publicKey: string | null;
  pushAvailable: boolean;
}

function decodeApplicationServerKey(value: string): ArrayBuffer {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const decoded = window.atob(base64);
  const buffer = new ArrayBuffer(decoded.length);
  const key = new Uint8Array(buffer);
  for (let index = 0; index < decoded.length; index += 1) {
    key[index] = decoded.charCodeAt(index);
  }
  return buffer;
}

async function subscriptionRequest(
  method: "POST" | "DELETE",
  subscription: PushSubscription
): Promise<void> {
  const response = await fetch("/api/admin/push-subscriptions", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(
      method === "POST"
        ? subscription.toJSON()
        : { endpoint: subscription.endpoint }
    ),
  });
  const result = (await response.json().catch(() => null)) as
    | { error?: string }
    | null;
  if (!response.ok) {
    throw new Error(result?.error ?? "Pengaturan notifikasi gagal disimpan.");
  }
}

export function AdminPushSetup() {
  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >("default");
  const [settings, setSettings] = useState<PushSettings | null>(null);
  const [registration, setRegistration] =
    useState<ServiceWorkerRegistration | null>(null);
  const [active, setActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        const supported =
          "Notification" in window &&
          "PushManager" in window &&
          "serviceWorker" in navigator;
        if (!supported) {
          if (!cancelled) setPermission("unsupported");
          return;
        }

        const currentPermission = Notification.permission;
        const [settingsResponse, existingRegistration] = await Promise.all([
          fetch("/api/admin/push-subscriptions", { cache: "no-store" }),
          navigator.serviceWorker.getRegistration(),
        ]);
        let currentRegistration =
          existingRegistration ??
          (process.env.NODE_ENV === "production"
            ? await navigator.serviceWorker.register("/sw.js")
            : null);
        if (currentRegistration && !currentRegistration.active) {
          currentRegistration = await navigator.serviceWorker.ready;
        }
        if (!settingsResponse.ok) {
          throw new Error("Status notifikasi admin tidak dapat dimuat.");
        }
        const pushSettings = (await settingsResponse.json()) as PushSettings;
        if (cancelled) return;

        setPermission(currentPermission);
        setSettings(pushSettings);
        setRegistration(currentRegistration ?? null);
        if (!currentRegistration || !pushSettings.pushAvailable) return;

        const subscription =
          await currentRegistration.pushManager.getSubscription();
        if (subscription && currentPermission === "granted") {
          await subscriptionRequest("POST", subscription);
          if (!cancelled) setActive(true);
        }
      } catch (initializationError) {
        if (!cancelled) {
          setError(
            initializationError instanceof Error
              ? initializationError.message
              : "Status notifikasi admin tidak dapat dimuat."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void initialize();
    return () => {
      cancelled = true;
    };
  }, []);

  async function enableNotifications() {
    setBusy(true);
    setError(null);
    try {
      if (!settings?.pushAvailable || !settings.publicKey) {
        throw new Error("Web Push belum dikonfigurasi di server.");
      }
      if (!registration) {
        throw new Error(
          "Service worker belum tersedia. Buka PWA admin dari situs HTTPS."
        );
      }

      const currentPermission =
        Notification.permission === "granted"
          ? "granted"
          : await Notification.requestPermission();
      setPermission(currentPermission);
      if (currentPermission !== "granted") {
        throw new Error(
          "Izin notifikasi belum diberikan. Izinkan notifikasi untuk situs ini."
        );
      }

      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeApplicationServerKey(settings.publicKey),
        }));
      await subscriptionRequest("POST", subscription);
      setActive(true);
    } catch (enableError) {
      setError(
        enableError instanceof Error
          ? enableError.message
          : "Notifikasi order tidak dapat diaktifkan."
      );
    } finally {
      setBusy(false);
    }
  }

  async function disableNotifications() {
    setBusy(true);
    setError(null);
    try {
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await subscriptionRequest("DELETE", subscription);
        await subscription.unsubscribe();
      }
      setActive(false);
    } catch (disableError) {
      setError(
        disableError instanceof Error
          ? disableError.message
          : "Notifikasi order tidak dapat dimatikan."
      );
    } finally {
      setBusy(false);
    }
  }

  const unavailable =
    permission === "unsupported" ||
    !settings?.pushAvailable ||
    !registration ||
    permission === "denied";

  return (
    <section className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-100 bg-white px-4 py-3 shadow-sm print:hidden">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          {active ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-ink-900">
            {active ? "Notifikasi order aktif di perangkat ini" : "Notifikasi order admin"}
          </p>
          <p className="mt-0.5 text-[0.68rem] leading-relaxed text-ink-500">
            {permission === "denied"
              ? "Izin diblokir. Ubah izin notifikasi situs dari pengaturan browser."
              : permission === "unsupported"
                ? "Browser ini tidak mendukung Web Push."
                : !settings?.pushAvailable
                  ? "Server belum dikonfigurasi untuk Web Push."
                  : !registration
                    ? "Service worker belum aktif. Gunakan PWA admin pada situs HTTPS."
                    : active
                      ? "Order baru akan memberi notifikasi meski PWA ditutup."
                      : "Izinkan notifikasi untuk mengetahui saat order baru masuk."}
          </p>
          {error && (
            <p role="alert" className="mt-1 text-[0.68rem] font-semibold text-red-600">
              {error}
            </p>
          )}
        </div>
      </div>

      {active ? (
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={loading || busy}
          onClick={disableNotifications}
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          Matikan
        </button>
      ) : (
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={loading || busy || unavailable}
          onClick={enableNotifications}
        >
          {busy || loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Bell className="h-3.5 w-3.5" />
          )}
          Aktifkan
        </button>
      )}
    </section>
  );
}
