"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { useToast } from "@/components/ui/toast";
import type { ReorderLine } from "@/lib/orders/reorder";

export function ReorderButton({
  orderNumber,
  token,
}: {
  orderNumber: string;
  token: string;
}) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { addItem, ready } = useCart();
  const { showToast } = useToast();

  async function reorder() {
    if (!ready || loading) return;
    setLoading(true);
    try {
      const response = await fetch("/api/orders/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, token }),
      });
      const data = (await response.json()) as {
        items?: ReorderLine[];
        skipped?: string[];
        quantityAdjusted?: boolean;
        needsPrintUpload?: boolean;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Pesanan ulang tidak dapat diproses.");
      }

      const items = Array.isArray(data.items) ? data.items : [];
      if (items.length === 0) {
        showToast(
          data.skipped?.[0] ?? "Produk pesanan lama sudah tidak tersedia.",
          "error"
        );
        return;
      }

      for (const item of items) addItem(item);

      const notices = [];
      if (data.skipped?.length) {
        notices.push(`${data.skipped.length} produk tidak tersedia`);
      }
      if (data.quantityAdjusted) notices.push("jumlah disesuaikan dengan stok");
      if (data.needsPrintUpload) notices.push("file cetak perlu diunggah ulang");
      if (notices.length) {
        showToast(`Keranjang diperbarui; ${notices.join("; ")}.`, "info");
      }
      router.push("/keranjang");
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Pesanan ulang tidak dapat diproses.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={reorder}
      disabled={!ready || loading}
      className="btn btn-primary"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <RotateCcw className="h-4 w-4" />
      )}
      Pesan lagi
    </button>
  );
}
