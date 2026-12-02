export const LAST_ORDER_STORAGE_KEY = "warung-faiz:last-order";

export interface LastOrder {
  orderNumber: string;
  orderPath: string;
  whatsapp?: string;
  total?: number;
  createdAt: string;
}

export function saveLastOrder(
  value: Omit<LastOrder, "createdAt"> & { createdAt?: string }
): void {
  if (typeof window === "undefined") return;
  try {
    const payload: LastOrder = {
      orderNumber: value.orderNumber,
      orderPath: value.orderPath,
      whatsapp: value.whatsapp,
      total: value.total,
      createdAt: value.createdAt ?? new Date().toISOString(),
    };
    window.localStorage.setItem(LAST_ORDER_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // localStorage bisa diblokir/penuh; checkout tetap berhasil.
  }
}

export function readLastOrder(): LastOrder | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_ORDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastOrder>;
    if (
      typeof parsed.orderNumber !== "string" ||
      typeof parsed.orderPath !== "string" ||
      !parsed.orderPath.startsWith("/pesanan/") ||
      parsed.orderPath.startsWith("/pesanan//") ||
      typeof parsed.createdAt !== "string"
    ) {
      return null;
    }
    return {
      orderNumber: parsed.orderNumber,
      orderPath: parsed.orderPath,
      whatsapp: typeof parsed.whatsapp === "string" ? parsed.whatsapp : undefined,
      total: typeof parsed.total === "number" ? parsed.total : undefined,
      createdAt: parsed.createdAt,
    };
  } catch {
    return null;
  }
}

export function clearLastOrder(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LAST_ORDER_STORAGE_KEY);
  } catch {
    // Diamkan bila penyimpanan tidak tersedia.
  }
}
