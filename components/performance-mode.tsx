"use client";

import { useEffect } from "react";

declare global {
  interface Navigator {
    deviceMemory?: number;
  }
}

export function PerformanceMode() {
  useEffect(() => {
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean };
    }).connection;
    const ua = navigator.userAgent.toLowerCase();
    const platform = navigator.platform?.toLowerCase() ?? "";
    const memory = navigator.deviceMemory;
    const cores = navigator.hardwareConcurrency;

    const lowPower =
      connection?.saveData === true ||
      (typeof memory === "number" && memory <= 2) ||
      (typeof cores === "number" && cores <= 2) ||
      /armv7l|i686|i386|x86_32|32-bit/.test(`${ua} ${platform}`);

    document.documentElement.classList.toggle("wf-low-power", lowPower);

    return () => {
      document.documentElement.classList.remove("wf-low-power");
    };
  }, []);

  return null;
}
