"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Clock3, PackageCheck, X } from "lucide-react";
import {
  clearLastOrder,
  readLastOrder,
  type LastOrder,
} from "@/lib/orders/last-order";
import { formatDate, formatIDR } from "@/lib/utils";

export function LastOrderCard() {
  const [lastOrder, setLastOrder] = useState<LastOrder | null>(null);

  useEffect(() => {
    setLastOrder(readLastOrder());
  }, []);

  if (!lastOrder) return null;

  function forget() {
    clearLastOrder();
    setLastOrder(null);
  }

  return (
    <div className="surface mx-auto mt-4 max-w-xl p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <Clock3 className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[0.68rem] font-bold uppercase tracking-wide text-ink-400">
              Pesanan terakhir di perangkat ini
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-ink-900">
              {lastOrder.orderNumber}
            </p>
            <p className="mt-0.5 text-[0.68rem] text-ink-500">
              {formatDate(lastOrder.createdAt, true)}
              {typeof lastOrder.total === "number"
                ? ` · ${formatIDR(lastOrder.total)}`
                : ""}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={forget}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-400 hover:bg-ink-50 hover:text-ink-700"
          aria-label="Hapus pesanan terakhir dari perangkat ini"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <Link href={lastOrder.orderPath} className="btn btn-primary btn-sm mt-3 w-full">
        <PackageCheck className="h-3.5 w-3.5" /> Buka pesanan terakhir
      </Link>
      <p className="mt-2 text-center text-[0.62rem] leading-relaxed text-ink-400">
        Tersimpan hanya di browser ini. Jika Anda berganti perangkat, hubungi
        admin dengan nama dan nomor WhatsApp yang dipakai saat checkout.
      </p>
    </div>
  );
}
