import test from "node:test";
import assert from "node:assert/strict";
import {
  LAST_ORDER_STORAGE_KEY,
  clearLastOrder,
  readLastOrder,
  saveLastOrder,
} from "@/lib/orders/last-order";

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

const storage = new MemoryStorage();
Object.defineProperty(globalThis, "window", {
  value: { localStorage: storage },
  configurable: true,
});

test("last order disimpan dan dibaca kembali", () => {
  storage.removeItem(LAST_ORDER_STORAGE_KEY);
  saveLastOrder({
    orderNumber: "WF-261202-ABCD",
    orderPath: "/pesanan/WF-261202-ABCD?token=abc",
    whatsapp: "08123456789",
    total: 12000,
    createdAt: "2026-12-02T10:00:00.000Z",
  });
  const order = readLastOrder();
  assert.equal(order?.orderNumber, "WF-261202-ABCD");
  assert.equal(order?.total, 12000);
  assert.equal(order?.whatsapp, "08123456789");
});

test("last order menolak path di luar halaman pesanan", () => {
  storage.setItem(
    LAST_ORDER_STORAGE_KEY,
    JSON.stringify({
      orderNumber: "WF-261202-ABCD",
      orderPath: "https://contoh.test/pesanan/palsu",
      createdAt: "2026-12-02T10:00:00.000Z",
    })
  );
  assert.equal(readLastOrder(), null);
});

test("clearLastOrder menghapus data perangkat", () => {
  saveLastOrder({
    orderNumber: "WF-261202-ABCD",
    orderPath: "/pesanan/WF-261202-ABCD?token=abc",
  });
  clearLastOrder();
  assert.equal(readLastOrder(), null);
});
