"use client";

import { Trash2 } from "lucide-react";
import { deleteProductAction } from "@/app/admin/actions";

export function DeleteProductButton({
  productId,
  productName,
  compact = false,
}: {
  productId: string;
  productName: string;
  compact?: boolean;
}) {
  return (
    <form action={deleteProductAction}>
      <input type="hidden" name="id" value={productId} />
      <button
        type="submit"
        onClick={(event) => {
          if (!window.confirm(`Hapus produk "${productName}" secara permanen?`)) {
            event.preventDefault();
          }
        }}
        className={
          compact
            ? "flex h-9 w-9 items-center justify-center rounded-xl text-red-600 hover:bg-red-50"
            : "flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 hover:text-red-700"
        }
        aria-label={`Hapus ${productName}`}
        title="Hapus produk nonaktif"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </form>
  );
}
