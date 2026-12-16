"use client";

import { MAX_ORDER_QUANTITY } from "@/lib/constants";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartLine, CartSnapshot } from "@/lib/types";
import { formatIDR } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

const STORAGE_KEY = "warung-faiz-cart-v1";

function lineKey(line: Omit<CartLine, "key">): string {
  const spec = line.printingSpec
    ? Object.entries(line.printingSpec)
        .filter(([, value]) => Boolean(value))
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, value]) => `${key}=${value}`)
        .join("&")
    : "";
  const customization = line.customization
    ? Object.entries(line.customization)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, value]) => `${key}=${value}`)
        .join("&")
    : "";
  return [
    line.productId,
    line.variantId ?? "",
    line.uploadId ?? "",
    spec,
    customization,
    line.note ?? "",
  ].join("::");
}

function isValidLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object") return false;
  const line = value as Partial<CartLine>;
  return Boolean(
    line.productId &&
      line.name &&
      line.slug &&
      (line.kind === "printing" ||
        line.kind === "snack" ||
        line.kind === "digital_invitation") &&
      Number.isFinite(line.unitPrice) &&
      Number.isInteger(line.quantity) &&
      Number(line.quantity) > 0 &&
      typeof line.key === "string" &&
      (!line.customization ||
        (typeof line.customization === "object" &&
          !Array.isArray(line.customization) &&
          Object.values(line.customization).every(
            (answer) => typeof answer === "string"
          ))) &&
      (!line.customizationLabels ||
        (typeof line.customizationLabels === "object" &&
          !Array.isArray(line.customizationLabels) &&
          Object.values(line.customizationLabels).every(
            (label) => typeof label === "string"
          )))
  );
}

function readCart(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartSnapshot;
    if (parsed?.version !== 1 || !Array.isArray(parsed.items)) return [];
    return parsed.items.filter(isValidLine);
  } catch {
    return [];
  }
}

interface CartContextValue {
  items: CartLine[];
  ready: boolean;
  count: number;
  subtotal: number;
  addItem: (item: Omit<CartLine, "key">) => void;
  removeItem: (key: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  setNote: (key: string, note: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    setItems(readCart());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 1, items } satisfies CartSnapshot)
      );
    } catch {
      // localStorage bisa penuh / diblokir; keranjang tetap berfungsi di memori.
    }
  }, [items, ready]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setItems(readCart());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const addItem = useCallback(
    (item: Omit<CartLine, "key">) => {
      if (item.stock <= 0) {
        showToast("Stok produk ini sedang habis.", "error");
        return;
      }
      const key = lineKey(item);
      setItems((current) => {
        const existing = current.find((line) => line.key === key);
        if (existing) {
          if (item.kind === "digital_invitation") {
            showToast("Data undangan ini sudah ada di keranjang.", "info");
            return current;
          }
          const nextQty = Math.min(
            existing.quantity + item.quantity,
            item.stock,
            MAX_ORDER_QUANTITY
          );
          if (nextQty === existing.quantity) {
            showToast("Jumlah di keranjang sudah mencapai batas stok.", "error");
            return current;
          }
          showToast(`${item.name} diperbarui di keranjang.`);
          return current.map((line) =>
            line.key === key ? { ...line, quantity: nextQty } : line
          );
        }
        showToast(`${item.name} masuk keranjang.`);
        return [
          ...current,
          {
            ...item,
            key,
            quantity:
              item.kind === "digital_invitation"
                ? 1
                : Math.min(item.quantity, item.stock, MAX_ORDER_QUANTITY),
          },
        ];
      });
    },
    [showToast]
  );

  const removeItem = useCallback(
    (key: string) => {
      setItems((current) => current.filter((line) => line.key !== key));
      showToast("Produk dihapus dari keranjang.", "info");
    },
    [showToast]
  );

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((current) =>
      current.map((line) => {
        if (line.key !== key) return line;
        if (line.kind === "digital_invitation") return { ...line, quantity: 1 };
        const next = Math.max(1, Math.min(Math.floor(quantity), line.stock, MAX_ORDER_QUANTITY));
        return { ...line, quantity: next };
      })
    );
  }, []);

  const setNote = useCallback((key: string, note: string) => {
    setItems((current) =>
      current.map((line) =>
        line.key === key ? { ...line, note: note.slice(0, 300) } : line
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // abaikan
    }
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const subtotal = items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    return {
      items,
      ready,
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      addItem,
      removeItem,
      setQuantity,
      setNote,
      clearCart,
    };
  }, [items, ready, addItem, removeItem, setQuantity, setNote, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart harus dipakai di dalam CartProvider");
  return context;
}

export function addItemLabel(item: {
  unitPrice: number;
  unit: string;
}): string {
  return `${formatIDR(item.unitPrice)} / ${item.unit}`;
}
