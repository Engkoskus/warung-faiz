import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  MapPin,
  MessageCircle,
  PackageCheck,
  Printer,
  Truck,
  Wallet,
} from "lucide-react";
import { getOrderByNumberCustomer } from "@/lib/data/orders";
import { getStoreSettings } from "@/lib/data/catalog";
import { QrisPayment } from "@/components/storefront/qris-payment";
import { PaymentProofForm } from "@/components/storefront/payment-proof-form";
import { ReorderButton } from "@/components/storefront/reorder-button";
import { buildOrderWhatsAppMessage, buildWhatsAppLink } from "@/lib/orders/helpers";
import {
  ORDER_STATUS_DESCRIPTION,
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  SHIPPING_METHOD_LABEL,
} from "@/lib/constants";
import { formatDateTime, formatIDR, normalizeWhatsapp } from "@/lib/utils";
import type { OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detail Pesanan",
  robots: { index: false, follow: false },
};

function statusTone(status: OrderStatus): string {
  if (status === "DIBATALKAN") return "chip-red";
  if (["SELESAI", "SELESAI_DITERIMA", "SIAP_DIAMBIL"].includes(status)) {
    return "chip-green";
  }
  if (["MENUNGGU_PEMBAYARAN", "MENUNGGU_KONFIRMASI", "MENUNGGU_FILE"].includes(status)) {
    return "chip-amber";
  }
  return "chip-brand";
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { orderNumber } = await params;
  const search = await searchParams;
  const tokenValue = search.token;
  const token = Array.isArray(tokenValue) ? tokenValue[0] : tokenValue;
  if (!token) notFound();

  const order = await getOrderByNumberCustomer(
    decodeURIComponent(orderNumber),
    token
  );
  if (!order) notFound();

  const settings = await getStoreSettings();
  const items = order.items ?? [];
  const message = buildOrderWhatsAppMessage({ ...order, items }, settings);
  const waUrl = buildWhatsAppLink(settings.whatsapp, message);
  const needsOnlinePayment =
    (order.paymentMethod === "qris" || order.paymentMethod === "transfer") &&
    order.paymentStatus === "unpaid" &&
    order.status !== "DIBATALKAN";
  const pendingPayment = (order.payments ?? []).find(
    (payment) => payment.status === "pending"
  );
  const payNow = pendingPayment?.amount ?? order.total;
  const isDpPayment = payNow < order.total;
  const helpUrl = buildWhatsAppLink(
    settings.whatsapp,
    `Halo Warung Faiz, saya mau bertanya soal pesanan ${order.orderNumber}.`
  );
  const hasProof = (order.payments ?? []).some(
    (payment) => Boolean(payment.proofFileId) && payment.status !== "rejected"
  );
  const confirmLocked = needsOnlinePayment && !hasProof;
  const qrisImageUrl = settings.qrisImageUrl || "/qris-warung-faiz.png";
  const fileQuery = `order=${encodeURIComponent(order.orderNumber)}&token=${encodeURIComponent(token)}`;

  return (
    <div className="container-page py-6 sm:py-10">
      <Link
        href="/lacak"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 hover:text-brand-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke pelacakan
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Detail pesanan</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink-950">
            {order.orderNumber}
          </h1>
          <p className="mt-1 text-xs text-ink-500">
            Dibuat {formatDateTime(order.createdAt)} · {order.customerName}
          </p>
        </div>
        <span className={`chip ${statusTone(order.status)} !px-3 !py-1.5 !text-xs`}>
          {ORDER_STATUS_LABEL[order.status]}
        </span>
      </div>
      <div className="mt-4">
        <ReorderButton orderNumber={order.orderNumber} token={token} />
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-4">
          <section className="surface overflow-hidden">
            <div className="border-b border-ink-100 bg-brand-50/60 px-4 py-3">
              <p className="flex items-center gap-1.5 text-sm font-extrabold text-ink-900">
                <Clock3 className="h-4 w-4 text-brand-600" /> Status pesanan
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-600">
                {ORDER_STATUS_DESCRIPTION[order.status]}
              </p>
            </div>
            <ol className="px-4 py-4">
              {(order.history ?? []).map((entry, index, list) => (
                <li key={entry.id} className="relative flex gap-3 pb-4 last:pb-0">
                  {index < list.length - 1 && (
                    <span className="absolute left-[9px] top-5 h-full w-px bg-ink-100" aria-hidden="true" />
                  )}
                  <span className="relative z-10 mt-1 h-[18px] w-[18px] shrink-0 rounded-full border-2 border-brand-400 bg-white" />
                  <div>
                    <p className="text-xs font-extrabold text-ink-800">
                      {ORDER_STATUS_LABEL[entry.toStatus as OrderStatus] ?? entry.toStatus}
                    </p>
                    {entry.note && (
                      <p className="mt-0.5 text-[0.7rem] leading-relaxed text-ink-500">{entry.note}</p>
                    )}
                    <p className="mt-0.5 text-[0.62rem] text-ink-400">
                      {formatDateTime(entry.createdAt)} · {entry.changedBy}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
              <p className="flex items-center gap-1.5 text-sm font-extrabold text-ink-900">
                <PackageCheck className="h-4 w-4 text-brand-600" /> Produk
              </p>
              <span className="text-[0.68rem] font-semibold text-ink-400">
                {items.reduce((sum, item) => sum + item.quantity, 0)} item
              </span>
            </div>
            <ul className="divide-y divide-ink-50">
              {items.map((item) => {
                const spec = item.printingSpec
                  ? [
                      item.printingSpec.paperSize,
                      item.printingSpec.material,
                      item.printingSpec.colorMode,
                      item.printingSpec.sides,
                      item.printingSpec.finishing,
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : "";
                return (
                  <li key={item.id} className="flex gap-3 px-4 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      {item.productKind === "printing" ? (
                        <Printer className="h-4 w-4" />
                      ) : (
                        <PackageCheck className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-ink-800">
                        {item.quantity}x {item.productName}
                        {item.variantName ? ` · ${item.variantName}` : ""}
                      </p>
                      {spec && <p className="mt-0.5 text-[0.65rem] text-ink-500">{spec}</p>}
                      {item.customization.length > 0 && (
                        <dl className="mt-1 space-y-0.5 rounded-lg bg-violet-50 px-2 py-1.5 text-[0.65rem] text-violet-900">
                          {item.customization.map((answer) => (
                            <div key={answer.key} className="break-words">
                              <dt className="inline font-bold">
                                {answer.label}:{" "}
                              </dt>
                              <dd className="inline">{answer.value}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                      {item.printingSpec?.analysis && (
                        <p className="mt-0.5 text-[0.62rem] text-ink-400">
                          Estimasi {item.printingSpec.analysis.pageCount} halaman:
                          {" "}B/W {item.printingSpec.analysis.blackWhitePages},
                          {" "}ringan {item.printingSpec.analysis.lightColorPages},
                          {" "}sedang {item.printingSpec.analysis.mediumColorPages},
                          {" "}full {item.printingSpec.analysis.fullColorPages}
                        </p>
                      )}
                      {item.printingSpec?.designNotes && (
                        <p className="mt-0.5 text-[0.65rem] italic text-ink-400">
                          Catatan desain: {item.printingSpec.designNotes}
                        </p>
                      )}
                      {item.note && (
                        <p className="mt-0.5 text-[0.65rem] text-ink-400">Catatan: {item.note}</p>
                      )}
                      {item.uploadedFileId && (
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <a
                            href={`/api/files/${item.uploadedFileId}?${fileQuery}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[0.65rem] font-bold text-brand-700 hover:underline"
                          >
                            <FileText className="h-3 w-3" /> Lihat file
                          </a>
                          <a
                            href={`/api/files/${item.uploadedFileId}?${fileQuery}&download=1`}
                            download
                            className="inline-flex items-center gap-1 text-[0.65rem] font-bold text-emerald-700 hover:underline"
                          >
                            <Download className="h-3 w-3" /> Unduh file
                          </a>
                        </div>
                      )}
                    </div>
                    <span className="shrink-0 text-xs font-extrabold text-ink-800">
                      {formatIDR(item.lineTotal)}
                    </span>
                  </li>
                );
              })}
            </ul>
            <dl className="space-y-2 border-t border-ink-100 px-4 py-3 text-xs">
              <div className="flex justify-between">
                <dt className="text-ink-500">Subtotal</dt>
                <dd className="font-bold text-ink-800">{formatIDR(order.subtotal)}</dd>
              </div>
              {order.discountTotal > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-500">
                    Diskon{order.pointsRedeemed > 0 ? ` (${order.pointsRedeemed} poin)` : ""}
                  </dt>
                  <dd className="font-bold text-emerald-700">-{formatIDR(order.discountTotal)}</dd>
                </div>
              )}
              {order.pointsToEarn > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-500">
                    {order.pointsEarned > 0 ? "Poin diperoleh" : "Poin setelah pesanan selesai"}
                  </dt>
                  <dd className="font-bold text-brand-700">
                    {order.pointsEarned > 0 ? order.pointsEarned : order.pointsToEarn}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-500">Ongkir</dt>
                <dd className="font-bold text-ink-800">{formatIDR(order.shippingCost)}</dd>
              </div>
              <div className="flex justify-between border-t border-ink-100 pt-2 text-sm">
                <dt className="font-extrabold text-ink-950">Total</dt>
                <dd className="font-extrabold text-brand-700">{formatIDR(order.total)}</dd>
              </div>
            </dl>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className="surface p-4">
            <p className="text-xs font-extrabold uppercase tracking-wide text-ink-500">
              Pengiriman & pembayaran
            </p>
            <div className="mt-3 space-y-3 text-xs">
              <div className="flex items-start gap-2">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                <div>
                  <p className="font-bold text-ink-800">
                    {SHIPPING_METHOD_LABEL[order.shippingMethod]}
                  </p>
                  {order.shippingMethod === "delivery" && (
                    <p className="mt-0.5 flex items-start gap-1 text-ink-500">
                      <MapPin className="mt-0.5 h-3 w-3 shrink-0" /> {order.address ?? "-"}
                    </p>
                  )}
                  {order.delivery?.trackingNumber && (
                    <p className="mt-0.5 text-ink-500">
                      Resi: {order.delivery.trackingNumber}
                      {order.delivery.courierName ? ` (${order.delivery.courierName})` : ""}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                <div>
                  <p className="font-bold text-ink-800">
                    {PAYMENT_METHOD_LABEL[order.paymentMethod]}
                  </p>
                  <p className="mt-0.5 text-ink-500">
                    {PAYMENT_STATUS_LABEL[order.paymentStatus]}
                  </p>
                  {order.paidAmount ? (
                    <p className="mt-0.5 text-emerald-700">
                      Terverifikasi: {formatIDR(order.paidAmount)}
                    </p>
                  ) : null}
                </div>
              </div>
              {order.paymentStatus !== "paid" && order.status !== "DIBATALKAN" && (
                <div className="space-y-2.5 rounded-xl border border-brand-200 bg-brand-50/60 p-3">
                  <p className="font-extrabold text-ink-900">
                    Panduan Pembayaran
                  </p>
                  {needsOnlinePayment && (
                    <dl className="rounded-lg border border-ink-100 bg-white p-2.5 text-[0.72rem]">
                      <div className="flex justify-between">
                        <dt className="text-ink-500">Total pesanan</dt>
                        <dd className="font-bold text-ink-900">{formatIDR(order.total)}</dd>
                      </div>
                      <div className="mt-1 flex justify-between">
                        <dt className="font-bold text-ink-800">
                          {isDpPayment ? "Bayar sekarang (DP 50%)" : "Bayar sekarang"}
                        </dt>
                        <dd className="font-extrabold text-brand-700">{formatIDR(payNow)}</dd>
                      </div>
                      {isDpPayment && (
                        <div className="mt-1 flex justify-between">
                          <dt className="text-ink-500">Sisa saat ambil/antar</dt>
                          <dd className="font-bold text-ink-900">
                            {formatIDR(order.total - payNow)}
                          </dd>
                        </div>
                      )}
                    </dl>
                  )}
                  {qrisImageUrl && order.paymentMethod === "qris" ? (
                    <QrisPayment
                      imageUrl={qrisImageUrl}
                      amount={payNow}
                      amountLabel={formatIDR(payNow)}
                      orderNumber={order.orderNumber}
                      bank={
                        settings.bankAccountNumber
                          ? {
                              name: settings.bankName ?? null,
                              number: settings.bankAccountNumber,
                              holder: settings.bankAccountName ?? null,
                            }
                          : null
                      }
                    />
                  ) : (
                    qrisImageUrl &&
                    order.paymentMethod !== "transfer" && (
                      <div className="rounded-lg border border-ink-100 bg-white p-2.5 text-center">
                        <p className="mb-1.5 text-[0.7rem] font-bold text-ink-700">
                          Scan QRIS E-Wallet / M-Banking
                        </p>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={qrisImageUrl}
                          alt="QRIS Warung Faiz"
                          className="mx-auto max-h-48 w-auto rounded-md object-contain"
                        />
                      </div>
                    )
                  )}
                  {settings.bankAccountNumber && order.paymentMethod !== "qris" && (
                    <div className="rounded-lg border border-ink-100 bg-white p-2.5">
                      <p className="text-[0.68rem] font-bold text-ink-500">
                        Transfer Rekening {settings.bankName ?? "Bank"}
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold tracking-wide text-ink-900">
                        {settings.bankAccountNumber}
                      </p>
                      {settings.bankAccountName && (
                        <p className="text-[0.7rem] text-ink-600">
                          a.n. {settings.bankAccountName}
                        </p>
                      )}
                    </div>
                  )}
                  {(order.shippingMethod === "pickup" || order.paymentMethod === "cash") && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-[0.7rem] text-emerald-900">
                      <p className="font-bold">Bayar di Toko saat Ambil Pesanan</p>
                      <p className="mt-0.5 leading-relaxed">
                        Anda juga dapat membayar langsung secara tunai atau scan QRIS di kasir Warung Faiz saat mengambil pesanan.
                      </p>
                    </div>
                  )}
                  <p className="text-[0.68rem] leading-relaxed text-ink-600">
                    {needsOnlinePayment
                      ? `Bayar tepat ${formatIDR(payNow)}, lalu unggah bukti pembayaran di bawah. Tombol hubungi admin aktif setelah bukti terkirim.`
                      : "Setelah melakukan transfer atau scan QRIS, kirimkan bukti pembayaran ke WhatsApp admin melalui tombol di bawah."}
                  </p>
                  {needsOnlinePayment && !hasProof && (
                    <p className="rounded-lg bg-amber-50 px-2.5 py-2 text-[0.68rem] font-semibold text-amber-800">
                      Batas pembayaran 24 jam sejak pesanan dibuat. Pesanan yang
                      belum dibayar akan dibatalkan otomatis.
                    </p>
                  )}
                  {needsOnlinePayment && (
                    <PaymentProofForm
                      orderNumber={order.orderNumber}
                      token={token}
                      hasProof={hasProof}
                    />
                  )}
                </div>
              )}
              {order.notes && (
                <div className="rounded-lg bg-ink-50 px-2.5 py-2">
                  <p className="font-bold text-ink-700">Catatan pesanan</p>
                  <p className="mt-0.5 text-ink-500">{order.notes}</p>
                </div>
              )}
            </div>
          </section>

          <section className="surface p-4">
            <p className="text-xs font-extrabold uppercase tracking-wide text-ink-500">
              Konfirmasi
            </p>
            <p className="mt-2 text-[0.72rem] leading-relaxed text-ink-500">
              Status awal pesanan adalah menunggu konfirmasi. Buka WhatsApp untuk
              mengonfirmasi detail pesanan, pembayaran, dan pengambilan.
            </p>
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-2.5 py-2 text-[0.65rem] font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" /> Pesanan sudah tersimpan
            </div>
            {confirmLocked ? (
              <>
                <button type="button" disabled className="btn btn-wa mt-3 w-full">
                  <MessageCircle className="h-4 w-4" /> Hubungi admin
                </button>
                <p className="mt-2 text-center text-[0.65rem] font-semibold text-amber-700">
                  Selesaikan pembayaran dan unggah bukti terlebih dahulu.
                </p>
                <a
                  href={helpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 block text-center text-[0.68rem] font-bold text-brand-700 underline"
                >
                  Ada kendala? Tanya admin
                </a>
              </>
            ) : (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-wa mt-3 w-full"
              >
                <MessageCircle className="h-4 w-4" /> Hubungi admin
              </a>
            )}
            <p className="mt-2 text-center text-[0.62rem] text-ink-400">
              Toko: {normalizeWhatsapp(settings.whatsapp)}
            </p>
          </section>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[0.68rem] leading-relaxed text-amber-800">
            Simpan tautan halaman ini. Akses memerlukan nomor pesanan dan token
            yang sama.
          </div>
        </aside>
      </div>
    </div>
  );
}
