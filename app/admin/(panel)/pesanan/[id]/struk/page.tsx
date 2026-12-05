import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getOrderByIdAdmin } from "@/lib/data/orders";
import {
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  SHIPPING_METHOD_LABEL,
} from "@/lib/constants";
import { formatIDR } from "@/lib/utils";
import { PrintButton } from "./print-button";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrderByIdAdmin(id);
  if (!order) return { title: "Struk Tidak Ditemukan" };
  return { title: `Struk ${order.orderNumber}` };
}

function formatTanggal(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function StrukPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrderByIdAdmin(id);
  if (!order) notFound();

  const items = order.items ?? [];
  const payments = (order.payments ?? []).filter((p) => p.status === "verified");
  const paidAmount = payments.reduce((s, p) => s + p.amount, 0);
  const remaining = Math.max(0, order.total - paidAmount);
  const isLunas = remaining === 0;

  return (
    <>
      {/* Tombol kontrol — hilang saat print */}
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link
          href={`/admin/pesanan/${id}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 hover:text-brand-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke pesanan
        </Link>
        <PrintButton />
      </div>

      {/* Struk */}
      <div
        id="struk-warung-faiz"
        className="mx-auto max-w-xs rounded-2xl border border-ink-100 bg-white p-6 shadow-soft print:m-0 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none"
      >
        {/* Kop toko */}
        <div className="mb-5 border-b border-dashed border-ink-200 pb-4 text-center">
          <p className="text-xl font-extrabold tracking-tight text-ink-900">WARUNG FAIZ</p>
          <p className="text-xs text-ink-500">Percetakan &amp; Camilan</p>
        </div>

        {/* Info transaksi */}
        <div className="mb-4 space-y-1.5 text-xs">
          <Row label="No. Pesanan" value={<strong>{order.orderNumber}</strong>} />
          <Row label="Tanggal" value={formatTanggal(order.createdAt)} />
          <Row label="Pelanggan" value={order.customerName} />
          <Row label="WhatsApp" value={order.customerWhatsapp} />
          <Row label="Pengiriman" value={SHIPPING_METHOD_LABEL[order.shippingMethod]} />
          {order.address && <Row label="Alamat" value={order.address} right="text-right" />}
        </div>

        {/* Daftar produk */}
        <div className="mb-4 border-t border-dashed border-ink-200 pt-3">
          <p className="mb-2 text-[0.65rem] font-bold uppercase tracking-widest text-ink-400">
            Produk
          </p>
          <div className="space-y-2.5">
            {items.map((item) => {
              const specs = [
                item.variantName,
                item.printingSpec?.paperSize,
                item.printingSpec?.material,
                item.printingSpec?.colorMode,
              ]
                .filter(Boolean)
                .join(" · ");
              return (
                <div key={item.id} className="text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-ink-900 leading-tight">{item.productName}</span>
                    <span className="shrink-0 font-bold text-ink-900">{formatIDR(item.lineTotal)}</span>
                  </div>
                  {specs && <p className="text-[0.63rem] text-ink-400 mt-0.5">{specs}</p>}
                  <p className="text-[0.65rem] text-ink-500 mt-0.5">
                    {item.quantity} × {formatIDR(item.unitPrice)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Ringkasan harga */}
        <div className="mb-4 border-t border-dashed border-ink-200 pt-3 space-y-1.5 text-xs">
          <Row label="Subtotal" value={formatIDR(order.subtotal)} />
          {order.discountTotal > 0 && (
            <Row label="Diskon" value={`− ${formatIDR(order.discountTotal)}`} valueClass="text-green-600 font-semibold" />
          )}
          {order.shippingCost > 0 && (
            <Row label="Ongkos kirim" value={formatIDR(order.shippingCost)} />
          )}
          <div className="flex items-center justify-between gap-2 border-t border-ink-200 pt-2 text-sm font-extrabold text-ink-900">
            <span>TOTAL</span>
            <span>{formatIDR(order.total)}</span>
          </div>
        </div>

        {/* Pembayaran */}
        {payments.length > 0 && (
          <div className="mb-4 border-t border-dashed border-ink-200 pt-3 space-y-1.5 text-xs">
            <p className="mb-2 text-[0.65rem] font-bold uppercase tracking-widest text-ink-400">
              Pembayaran
            </p>
            {payments.map((p) => (
              <Row
                key={p.id}
                label={`${PAYMENT_METHOD_LABEL[p.method]}${p.paidAt ? ` · ${formatTanggal(p.paidAt)}` : ""}`}
                value={formatIDR(p.amount)}
                valueClass="text-green-700 font-semibold"
              />
            ))}
            <div className="flex items-center justify-between gap-2 font-semibold text-xs pt-1">
              <span className="text-ink-600">Total dibayar</span>
              <span className="text-green-700">{formatIDR(paidAmount)}</span>
            </div>
            {remaining > 0 && (
              <div className="flex items-center justify-between gap-2 font-bold text-xs text-red-600">
                <span>Sisa tagihan</span>
                <span>{formatIDR(remaining)}</span>
              </div>
            )}
            <div
              className={`mt-2 rounded-xl py-2 text-center text-xs font-extrabold tracking-wide ${
                isLunas
                  ? "bg-green-50 text-green-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {isLunas ? "✓ LUNAS" : "⏳ BELUM LUNAS"}
            </div>
          </div>
        )}

        {/* Status */}
        <div className="mb-4 border-t border-dashed border-ink-200 pt-3 space-y-1.5 text-xs">
          <Row label="Status pesanan" value={<span className="capitalize font-semibold">{order.status}</span>} />
          <Row label="Status bayar" value={PAYMENT_STATUS_LABEL[order.paymentStatus]} />
        </div>

        {/* Catatan */}
        {order.notes && (
          <div className="mb-4 rounded-xl bg-ink-50 p-3 text-xs text-ink-600">
            <span className="font-bold">Catatan: </span>{order.notes}
          </div>
        )}

        {/* Footer */}
        <div className="border-t border-dashed border-ink-200 pt-4 text-center text-[0.63rem] leading-relaxed text-ink-400">
          <p>Terima kasih sudah mempercayakan kebutuhan Anda</p>
          <p>kepada <strong className="text-ink-600">Warung Faiz</strong>.</p>
          <p className="mt-1.5">Simpan struk ini sebagai bukti transaksi.</p>
        </div>
      </div>

      {/* Print styles */}
      <style>{`
        @media print {
          nav, aside, header { display: none !important; }
          .print\\:hidden { display: none !important; }
          body { background: white !important; }
          #struk-warung-faiz {
            width: 76mm;
            padding: 4mm !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }
        }
      `}</style>
    </>
  );
}

function Row({
  label,
  value,
  right,
  valueClass,
}: {
  label: string;
  value: React.ReactNode;
  right?: string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="shrink-0 text-ink-500">{label}</span>
      <span className={`${right ?? ""} ${valueClass ?? "text-ink-800"}`}>{value}</span>
    </div>
  );
}
