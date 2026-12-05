"use client";

import { useEffect } from "react";

export function ServiceWorkerCleanup() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const serviceWorkerUrl = new URL("/sw.js", window.location.origin).href;
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) =>
        Promise.all(
          registrations
            .filter((registration) =>
              [
                registration.active,
                registration.installing,
                registration.waiting,
              ].some((worker) => worker?.scriptURL === serviceWorkerUrl)
            )
            .map((registration) => registration.unregister())
        )
      )
      .catch((error: unknown) => {
        console.error("Gagal menghapus service worker WARUNG FAIZ:", error);
      });
  }, []);

  return null;
}
