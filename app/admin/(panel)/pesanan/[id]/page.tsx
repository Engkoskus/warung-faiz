import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  PackageCheck,
  Printer,
  Wallet,
} from "lucide-react";
import { getOrderByIdAdmin } from "@/lib/data/orders";
import {
  addPaymentAction,
  updateDeliveryAction,
  updateOrderFlagsAction,
  updateOrderStatusAction,
  updatePaymentStatusAction,
} from "@/app/admin/actions";
import {
  DESIGN_STATUS_LABEL,
  ORDER_STATUS_DESCRIPTION,
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_RECORD_STATUS_LABEL,
  PAYMENT_STATUS_LABEL,
  PRICE_STATUS_LABEL,
  SHIPPING_METHOD_LABEL,
  allowedStatusesFor,
} from "@/lib/constants";
import type { OrderStatus } from "@/lib/types";
import { formatDateTime, formatIDR } from "@/lib/utils";
import { buildWhatsAppLink } from "@/lib/orders/helpers";
import { Banner, PageHeader, StatusBadge } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Detail Pesanan" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] ?? "" : v ?? "");

export default async function AdminOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const search = await searchParams;
  const ok = one(search.ok);
  const error = one(search.error);
  const order = await getOrderByIdAdmin(id);
  if (!order) notFound();

  const items = order.items ?? [];
  const payments = order.payments ?? [];
  const history = order.history ?? [];
  const remaining = Math.max(0, order.total - (order.paidAmount ?? 0));
  const statusOptions = allowedStatusesFor(order.orderType);
  const dpAmount = Math.ceil(order.total * 0.5);
  const dpRemaining = Math.max(0, order.total - dpAmount);
  const siteUrl = (process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const paymentPageUrl = `${siteUrl}/pesanan/${order.orderNumber}`;
  const dpRequestUrl = order.customerWhatsapp
    ? buildWhatsAppLink(
        order.customerWhatsapp,
        [
          `Halo Kak ${order.customerName}, terima kasih sudah memesan di Warung Faiz 🙏`,
          `File pesanan nomor *${order.orderNumber}* sudah kami cek dan siap diproses.`,
          "",
          "Berikut rincian pastinya:",
          `• Total Biaya: ${formatIDR(order.total)}`,
          `• DP 50% (untuk kunci antrean & bahan cetak): ${formatIDR(dpAmount)}`,
          `• Sisa Pelunasan (saat diambil/diantar): ${formatIDR(dpRemaining)}`,
          "",
          `Silakan lakukan pembayaran DP melalui halaman pesanan berikut: ${paymentPageUrl}`,
          "Jika sudah transfer, mohon kirimkan buktinya ya Kak agar langsung kami prioritaskan cetaknya. Terima kasih! 😊",
        ].join("\n"),
      )
    : null;
  const dpConfirmedUrl = order.customerWhatsapp
    ? buildWhatsAppLink(
        order.customerWhatsapp,
        `Halo Kak ${order.customerName}, DP untuk pesanan *${order.orderNumber}* sudah kami terima ya 🙏\nStatus pesanan sudah kami *Konfirmasi* dan langsung masuk antrean cetak. Nanti kalau sudah selesai, kami kabari lagi ya Kak! 😊`,
      )
    : null;

  return (
    <div>
      <Link href="/admin/pesanan" className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 hover:text-brand-700">
        <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke pesanan
      </Link>
      <PageHeader
        title={order.orderNumber}
        description={`${order.customerName} · ${formatDateTime(order.createdAt)} · ${SHIPPING_METHOD_LABEL[order.shippingMethod]}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <Link href={`/pesanan/${order.orderNumber}`} target="_blank" className="btn btn-outline btn-sm">
              Halaman pelanggan
            </Link>
            <Link href={`/admin/pesanan/${id}/struk`} className="btn btn-outline btn-sm flex items-center gap-1.5">
              <Printer className="h-3.5 w-3.5" />
              Cetak Struk
            </Link>
            {dpRequestUrl && (
              <a
                href={dpRequestUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-wa btn-sm"
              >
                Kirim Tagihan DP (WA)
              </a>
            )}
            {dpConfirmedUrl && (
              <a
                href={dpConfirmedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm"
              >
                Kabari DP Diterima (WA)
              </a>
            )}
          </div>
        }
      />
      <Banner ok={ok} error={error} />

      <div className="grid gap-4 xl:grid-cols-[1fr_360px] xl:items-start">
        <div className="space-y-4">
          <section className="admin-card p-4 sm:p-5">
            <h2 className="text-sm font-extrabold text-ink-900">Produk</h2>
            <div className="admin-mobile-list mt-3 md:hidden">
              {items.map((item) => (
                <article key={item.id} className="rounded-xl border border-ink-100 bg-ink-50/40 p-3 text-xs">
                  <p className="font-bold text-ink-900">{item.productName}</p>
                  <p className="mt-0.5 text-[0.68rem] text-ink-500">
                    {[item.variantName, item.printingSpec?.paperSize, item.printingSpec?.material, item.printingSpec?.colorMode]
                      .filter(Boolean)
                      .join(" · ") || item.productKind}
                  </p>
                  {item.printingSpec?.analysis && (
                    <p className="mt-1 text-[0.65rem] font-semibold text-brand-700">
                      Analisis {item.printingSpec.analysis.pageCount} halaman:
                      {" "}B/W {item.printingSpec.analysis.blackWhitePages},
                      {" "}ringan {item.printingSpec.analysis.lightColorPages},
                      {" "}sedang {item.printingSpec.analysis.mediumColorPages},
                      {" "}full {item.printingSpec.analysis.fullColorPages}
                    </p>
                  )}
                  {item.customization.length > 0 && (
                    <dl className="mt-1 space-y-1 rounded-lg bg-violet-50 p-2 text-[0.68rem] text-violet-950">
                      {item.customization.map((answer) => (
                        <div key={answer.key} className="break-words">
                          <dt className="font-bold">{answer.label}</dt>
                          <dd>{answer.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {item.note && <p className="mt-1 text-[0.68rem] italic text-ink-500">{item.note}</p>}
                  {item.uploadedFileId && (
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <a href={`/api/files/${item.uploadedFileId}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[0.68rem] font-bold text-brand-700 hover:underline">
                        <FileText className="h-3.5 w-3.5" /> Lihat file
                      </a>
                      <a href={`/api/files/${item.uploadedFileId}?download=1`} download className="inline-flex items-center gap-1 text-[0.68rem] font-bold text-emerald-700 hover:underline">
                        <Download className="h-3.5 w-3.5" /> Unduh ke perangkat
                      </a>
                    </div>
                  )}
                  <dl className="mt-2.5 grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-white p-2">
                      <dt className="text-ink-500">Harga</dt>
                      <dd className="font-semibold text-ink-800">{formatIDR(item.unitPrice)}</dd>
                    </div>
                    <div className="rounded-lg bg-white p-2">
                      <dt className="text-ink-500">Qty</dt>
                      <dd className="font-semibold text-ink-800">{item.quantity}</dd>
                    </div>
                    <div className="col-span-2 flex items-center justify-between gap-2 rounded-lg bg-white p-2">
                      <dt className="text-ink-500">Total</dt>
                      <dd className="font-extrabold text-ink-900">{formatIDR(item.lineTotal)}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
            <div className="admin-table-desktop mt-3 w-full max-w-full overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Produk</th>
                    <th>Harga</th>
                    <th>Qty</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <p className="font-bold text-ink-900">{item.productName}</p>
                        <p className="text-[0.62rem] text-ink-400">
                          {[item.variantName, item.printingSpec?.paperSize, item.printingSpec?.material, item.printingSpec?.colorMode]
                            .filter(Boolean)
                            .join(" · ") || item.productKind}
                        </p>
                        {item.printingSpec?.analysis && (
                          <p className="mt-1 text-[0.62rem] font-semibold text-brand-700">
                            Analisis {item.printingSpec.analysis.pageCount} hlm:
                            {" "}B/W {item.printingSpec.analysis.blackWhitePages},
                            {" "}ringan {item.printingSpec.analysis.lightColorPages},
                            {" "}sedang {item.printingSpec.analysis.mediumColorPages},
                            {" "}full {item.printingSpec.analysis.fullColorPages}
                          </p>
                        )}
                        {item.customization.length > 0 && (
                          <dl className="mt-1 space-y-0.5 rounded-lg bg-violet-50 p-2 text-[0.65rem] text-violet-950">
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
                        {item.note && <p className="mt-0.5 text-[0.62rem] italic text-ink-400">{item.note}</p>}
                        {item.uploadedFileId && (
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <a href={`/api/files/${item.uploadedFileId}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[0.65rem] font-bold text-brand-700 hover:underline">
                              <FileText className="h-3 w-3" /> Lihat file
                            </a>
                            <a href={`/api/files/${item.uploadedFileId}?download=1`} download className="inline-flex items-center gap-1 text-[0.65rem] font-bold text-emerald-700 hover:underline">
                              <Download className="h-3 w-3" /> Unduh ke perangkat
                            </a>
                          </div>
                        )}
                      </td>
                      <td>{formatIDR(item.unitPrice)}</td>
                      <td>{item.quantity}</td>
                      <td className="font-bold">{formatIDR(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="mt-3 space-y-1.5 border-t border-ink-100 pt-3 text-xs">
              <div className="flex justify-between"><dt className="text-ink-500">Subtotal</dt><dd className="font-semibold">{formatIDR(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-500">Ongkir</dt><dd className="font-semibold">{formatIDR(order.shippingCost)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-500">Diskon</dt><dd className="font-semibold">-{formatIDR(order.discountTotal)}</dd></div>
              <div className="flex justify-between border-t border-ink-100 pt-2 text-sm"><dt className="font-extrabold">Total</dt><dd className="font-extrabold text-brand-700">{formatIDR(order.total)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-500">Terbayar</dt><dd className="font-semibold text-emerald-700">{formatIDR(order.paidAmount ?? 0)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-500">Sisa</dt><dd className="font-semibold text-ink-900">{formatIDR(remaining)}</dd></div>
            </dl>
          </section>

          <section className="admin-card p-4 sm:p-5">
            <h2 className="text-sm font-extrabold text-ink-900">Pelanggan & catatan</h2>
            <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
              <div><p className="text-ink-400">Nama</p><p className="font-bold text-ink-800">{order.customerName}</p></div>
              <div><p className="text-ink-400">WhatsApp</p><p className="font-bold text-ink-800">{order.customerWhatsapp || "Tidak diberikan"}</p></div>
              <div><p className="text-ink-400">Kategori pelanggan</p><p className="font-bold text-ink-800">{order.customerSegment === "teacher" ? "Mitra Guru" : order.customerSegment === "student" ? "Siswa" : "Umum"}</p></div>
              {order.schoolName && <div><p className="text-ink-400">Sekolah</p><p className="font-bold text-ink-800">{order.schoolName}{order.schoolLevel ? ` · ${order.schoolLevel}` : ""}{order.studentClass ? ` · Kelas ${order.studentClass}` : ""}</p></div>}
              <div><p className="text-ink-400">Pembayaran</p><p className="font-bold text-ink-800">{PAYMENT_METHOD_LABEL[order.paymentMethod]} · {PAYMENT_STATUS_LABEL[order.paymentStatus]}</p></div>
              <div><p className="text-ink-400">Pengiriman</p><p className="font-bold text-ink-800">{SHIPPING_METHOD_LABEL[order.shippingMethod]}</p></div>
              {order.address && <div className="sm:col-span-2"><p className="text-ink-400">Alamat</p><p className="font-semibold text-ink-800">{order.address}</p></div>}
              {order.notes && <div className="sm:col-span-2"><p className="text-ink-400">Catatan pelanggan</p><p className="font-semibold text-ink-800">{order.notes}</p></div>}
            </div>
          </section>

          <section className="admin-card p-4 sm:p-5">
            <h2 className="text-sm font-extrabold text-ink-900">Riwayat status</h2>
            <ol className="mt-3 space-y-2.5">
              {history.map((entry) => (
                <li key={entry.id} className="flex gap-2.5 text-xs">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
                  <div>
                    <p className="font-bold text-ink-800">{ORDER_STATUS_LABEL[entry.toStatus as OrderStatus] ?? entry.toStatus}</p>
                    {entry.note && <p className="text-[0.68rem] text-ink-500">{entry.note}</p>}
                    <p className="text-[0.62rem] text-ink-400">{formatDateTime(entry.createdAt)} · {entry.changedBy}</p>
                  </div>
                </li>
              ))}
              {history.length === 0 && <li className="text-xs text-ink-400">Belum ada riwayat.</li>}
            </ol>
          </section>
        </div>

        <div className="space-y-4">
          <section className="admin-card p-4">
            <h2 className="text-sm font-extrabold text-ink-900">Ubah status</h2>
            <p className="mt-1 text-[0.68rem] text-ink-500">{ORDER_STATUS_DESCRIPTION[order.status]}</p>
            <form action={updateOrderStatusAction} className="mt-3 space-y-2">
              <input type="hidden" name="orderId" value={order.id} />
              <select name="status" defaultValue={order.status} className="admin-input">
                {statusOptions.map((status) => (
                  <option key={status} value={status}>{ORDER_STATUS_LABEL[status]}</option>
                ))}
              </select>
              <input name="note" className="admin-input" placeholder="Catatan perubahan (opsional)" maxLength={500} />
              <button type="submit" className="btn btn-primary btn-sm w-full">Simpan status</button>
            </form>
          </section>

          <section className="admin-card p-4">
            <h2 className="text-sm font-extrabold text-ink-900">Flags produksi</h2>
            <form action={updateOrderFlagsAction} className="mt-3 space-y-2">
              <input type="hidden" name="orderId" value={order.id} />
              <div>
                <label className="admin-label">Status desain</label>
                <select name="designStatus" defaultValue={order.designStatus} className="admin-input">
                  {Object.entries(DESIGN_STATUS_LABEL).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="admin-label">Status harga</label>
                <select name="priceStatus" defaultValue={order.priceStatus} className="admin-input">
                  {Object.entries(PRICE_STATUS_LABEL).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="admin-label">Catatan admin</label>
                <textarea name="adminNote" defaultValue={order.adminNote ?? ""} className="admin-input min-h-20" maxLength={1000} />
              </div>
              <button type="submit" className="btn btn-outline btn-sm w-full">Simpan flags</button>
            </form>
          </section>

          <section className="admin-card p-4">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink-900">
              <Wallet className="h-4 w-4 text-emerald-600" /> Pembayaran
            </h2>
            <ul className="mt-2 space-y-2">
              {payments.map((payment) => (
                <li key={payment.id} className="rounded-lg border border-ink-100 p-2.5 text-[0.68rem]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-ink-800">{formatIDR(payment.amount)} · {PAYMENT_METHOD_LABEL[payment.method]}</p>
                    <span className="chip chip-navy">{PAYMENT_RECORD_STATUS_LABEL[payment.status]}</span>
                  </div>
                  <p className="mt-0.5 text-ink-400">{formatDateTime(payment.createdAt)}{payment.reference ? ` · ${payment.reference}` : ""}</p>
                  {payment.proofFileId && (
                    <a
                      href={`/api/files/${payment.proofFileId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block font-bold text-brand-700 underline"
                    >
                      Lihat bukti pembayaran
                    </a>
                  )}
                  {payment.status === "pending" && (
                    <div className="mt-1.5 flex gap-1.5">
                      <form action={updatePaymentStatusAction}>
                        <input type="hidden" name="orderId" value={order.id} />
                        <input type="hidden" name="paymentId" value={payment.id} />
                        <input type="hidden" name="status" value="verified" />
                        <button type="submit" className="btn btn-primary !px-2 !py-1 !text-[0.62rem]">Verifikasi</button>
                      </form>
                      <form action={updatePaymentStatusAction}>
                        <input type="hidden" name="orderId" value={order.id} />
                        <input type="hidden" name="paymentId" value={payment.id} />
                        <input type="hidden" name="status" value="rejected" />
                        <button type="submit" className="btn btn-outline !px-2 !py-1 !text-[0.62rem]">Tolak</button>
                      </form>
                    </div>
                  )}
                </li>
              ))}
              {payments.length === 0 && <li className="text-xs text-ink-400">Belum ada pembayaran.</li>}
            </ul>
            <form action={addPaymentAction} className="mt-3 space-y-2 border-t border-ink-100 pt-3">
              <input type="hidden" name="orderId" value={order.id} />
              <input name="amount" type="number" min={1} defaultValue={remaining || order.total} className="admin-input" placeholder="Jumlah" required />
              <div className="grid grid-cols-2 gap-2">
                <select name="method" defaultValue={order.paymentMethod} className="admin-input">
                  <option value="cash">Tunai</option>
                  <option value="transfer">Transfer</option>
                  <option value="qris">QRIS</option>
                  <option value="va">Virtual Account</option>
                </select>
                <select name="status" defaultValue="verified" className="admin-input">
                  <option value="pending">Pending</option>
                  <option value="verified">Terverifikasi</option>
                  <option value="rejected">Ditolak</option>
                </select>
              </div>
              <input name="reference" className="admin-input" placeholder="Referensi (opsional)" maxLength={120} />
              <input name="notes" className="admin-input" placeholder="Catatan (opsional)" maxLength={300} />
              <button type="submit" className="btn btn-primary btn-sm w-full">Catat pembayaran</button>
            </form>
          </section>

          {order.shippingMethod === "delivery" && (
            <section className="admin-card p-4">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink-900">
                <PackageCheck className="h-4 w-4 text-brand-600" /> Pengiriman
              </h2>
              <form action={updateDeliveryAction} className="mt-3 space-y-2">
                <input type="hidden" name="orderId" value={order.id} />
                <input name="courierName" defaultValue={order.delivery?.courierName ?? ""} className="admin-input" placeholder="Kurir" maxLength={80} />
                <input name="trackingNumber" defaultValue={order.delivery?.trackingNumber ?? ""} className="admin-input" placeholder="Nomor resi" maxLength={120} />
                <textarea name="deliveryNotes" defaultValue={order.delivery?.notes ?? ""} className="admin-input min-h-16" placeholder="Catatan kurir" maxLength={500} />
                <label className="flex items-center gap-2 text-[0.68rem] font-bold text-ink-700">
                  <input type="checkbox" name="markShipped" className="h-4 w-4 accent-brand-600" /> Tandai dikirim
                </label>
                <label className="flex items-center gap-2 text-[0.68rem] font-bold text-ink-700">
                  <input type="checkbox" name="markDelivered" className="h-4 w-4 accent-brand-600" /> Tandai diterima
                </label>
                <button type="submit" className="btn btn-outline btn-sm w-full">Simpan pengiriman</button>
              </form>
            </section>
          )}

          <section className="admin-card p-4">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink-900">
              <Printer className="h-4 w-4 text-brand-600" /> Ringkasan produksi
            </h2>
            <div className="mt-2 space-y-1.5 text-[0.68rem]">
              <p className="flex justify-between"><span className="text-ink-500">Desain</span><span className="font-bold">{DESIGN_STATUS_LABEL[order.designStatus]}</span></p>
              <p className="flex justify-between"><span className="text-ink-500">Harga</span><span className="font-bold">{PRICE_STATUS_LABEL[order.priceStatus]}</span></p>
              <p className="flex justify-between"><span className="text-ink-500">Stok dikembalikan</span><span className="font-bold">{order.stockRestored ? "Ya" : "Belum"}</span></p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
