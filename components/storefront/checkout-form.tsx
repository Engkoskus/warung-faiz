"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  PackageCheck,
  Coins,
  Wallet,
} from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { saveLastOrder } from "@/lib/orders/last-order";
import { formatIDR } from "@/lib/utils";
import {
  discountForPoints,
  maxRedeemablePoints,
  pointsForSpend,
} from "@/lib/loyalty/rules";
import type { PaymentMethod } from "@/lib/types";

interface CheckoutResult {
  orderNumber: string;
  status: string;
  total: number;
  orderPath: string;
  whatsappUrl: string;
  pointsRedeemed: number;
  pointsToEarn: number;
}

const fieldError = (details: Record<string, string[]> | undefined, key: string) =>
  details?.[key]?.[0];

const paymentMethods: { value: PaymentMethod; title: string }[] = [
  { value: "qris", title: "QRIS" },
  { value: "va", title: "Virtual Account" },
  { value: "cash", title: "Tunai saat ambil" },
];

export function CheckoutForm({
  deliveryFee,
  minOrder,
  midtransEnabled,
}: {
  deliveryFee: number;
  minOrder: number;
  midtransEnabled: boolean;
}) {
  const { items, ready, subtotal, clearCart } = useCart();
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [previousOrderNumber, setPreviousOrderNumber] = useState("");
  const [pointsBalance, setPointsBalance] = useState<number | null>(null);
  const [loyaltyLoading, setLoyaltyLoading] = useState(false);
  const [loyaltyError, setLoyaltyError] = useState<string | null>(null);
  const [usePoints, setUsePoints] = useState(false);
  const [shippingMethod, setShippingMethod] = useState<"pickup" | "delivery">(
    "pickup"
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [agreeEstimate, setAgreeEstimate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, string[]> | undefined>();
  const [result, setResult] = useState<CheckoutResult | null>(null);

  const hasPrinting = items.some((item) => item.kind === "printing");
  const requiresDp =
    items.some((item) => item.dpPolicy === "always") ||
    (items.some((item) => (item.dpPolicy ?? "default") === "default" && item.kind === "printing") &&
      subtotal >= 100_000);
  const hasPhysicalItems = items.some(
    (item) => item.kind !== "digital_invitation"
  );
  const effectiveShippingMethod = hasPhysicalItems ? shippingMethod : "pickup";
  const shippingCost =
    effectiveShippingMethod === "delivery" ? deliveryFee : 0;
  const pointsToRedeem = usePoints
    ? maxRedeemablePoints(pointsBalance ?? 0, subtotal)
    : 0;
  const pointsDiscount = discountForPoints(pointsToRedeem);
  const pointsToEarn = pointsForSpend(subtotal - pointsDiscount);
  const total = subtotal - pointsDiscount + shippingCost;

  if (!ready) {
    return <div className="surface p-8 text-center text-sm text-ink-500">Memuat…</div>;
  }

  if (result) {
    return (
      <div className="surface mx-auto max-w-2xl p-6 text-center sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h2 className="mt-4 text-2xl font-extrabold text-ink-950">
          Pesanan berhasil dicatat
        </h2>
        <p className="mt-2 text-sm text-ink-500">
          Nomor pesanan <strong className="text-ink-900">{result.orderNumber}</strong>{" "}
          sudah tersimpan. Status awal: <strong>menunggu konfirmasi</strong>.
        </p>

        <div className="mt-5 rounded-2xl border border-ink-100 bg-ink-50/60 p-4 text-left text-sm">
          <div className="flex justify-between">
            <span className="text-ink-500">Total</span>
            <span className="font-extrabold text-ink-950">
              {formatIDR(result.total)}
            </span>
          </div>
          <p className="mt-2 text-[0.72rem] leading-relaxed text-ink-500">
            Membuka WhatsApp belum berarti pesanan dikonfirmasi atau dibayar.
            Admin akan memeriksa ketersediaan, ongkir, dan detail pembayaran.
          </p>
          {result.pointsRedeemed > 0 && (
            <p className="mt-2 text-xs font-bold text-emerald-700">
              {result.pointsRedeemed} poin digunakan untuk diskon{" "}
              {formatIDR(discountForPoints(result.pointsRedeemed))}.
            </p>
          )}
          {result.pointsToEarn > 0 && (
            <p className="mt-1 text-xs font-bold text-brand-700">
              Anda akan mendapat {result.pointsToEarn} poin setelah pesanan
              selesai.
            </p>
          )}
        </div>

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <a
            href={result.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-wa"
          >
            <MessageCircle className="h-4 w-4" /> Buka WhatsApp
          </a>
          <Link href={result.orderPath} className="btn btn-outline">
            <PackageCheck className="h-4 w-4" /> Lihat detail pesanan
          </Link>
        </div>
        <Link href="/katalog" className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline">
          Lanjut belanja <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <p className="mt-3 text-[0.65rem] leading-relaxed text-ink-400">
          Nomor pesanan ini juga tersimpan otomatis di browser perangkat ini.
          Buka menu <Link href="/lacak" className="font-bold text-brand-700 hover:underline">Lacak Pesanan</Link>{" "}
          jika Anda lupa nomornya.
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="surface mx-auto max-w-xl p-8 text-center">
        <h2 className="text-xl font-extrabold text-ink-950">Keranjang kosong</h2>
        <p className="mt-2 text-sm text-ink-500">
          Tambahkan produk terlebih dahulu sebelum checkout.
        </p>
        <Link href="/katalog" className="btn btn-primary mt-4">
          Buka katalog
        </Link>
      </div>
    );
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setDetails(undefined);
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          whatsapp,
          shippingMethod: effectiveShippingMethod,
          paymentMethod,
          address: effectiveShippingMethod === "delivery" ? address : null,
          notes: notes.trim() || null,
          pointsToRedeem,
          loyaltyOrderNumber:
            pointsToRedeem > 0 ? previousOrderNumber.trim() : undefined,
          agreeEstimate: hasPrinting ? agreeEstimate : undefined,
          items: items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId ?? null,
            quantity: item.quantity,
            note: item.note ?? null,
            printingSpec: item.printingSpec ?? null,
            printAnalysis: item.printAnalysis,
            uploadId: item.uploadId ?? null,
            customization: item.customization ?? {},
          })),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        details?: Record<string, string[]>;
        orderNumber?: string;
        total?: number;
        orderPath?: string;
        whatsappUrl?: string;
        paymentUrl?: string | null;
        status?: string;
        pointsRedeemed?: number;
        pointsToEarn?: number;
      } | null;

      if (!res.ok || !data?.orderNumber || !data.orderPath || !data.whatsappUrl) {
        setError(data?.error ?? "Checkout gagal. Coba lagi.");
        setDetails(data?.details);
        return;
      }

      saveLastOrder({
        orderNumber: data.orderNumber,
        orderPath: data.orderPath,
        whatsapp,
        total: data.total ?? total,
      });
      clearCart();
      if (data.paymentUrl) {
        window.location.assign(data.paymentUrl);
        return;
      }
      setResult({
        orderNumber: data.orderNumber,
        status: data.status ?? "MENUNGGU_KONFIRMASI",
        total: data.total ?? total,
        orderPath: data.orderPath,
        whatsappUrl: data.whatsappUrl,
        pointsRedeemed: data.pointsRedeemed ?? pointsToRedeem,
        pointsToEarn: data.pointsToEarn ?? pointsToEarn,
      });
    } catch {
      setError("Tidak dapat menghubungi server. Periksa koneksi Anda.");
    } finally {
      setSubmitting(false);
    }
  }

  async function checkLoyaltyBalance() {
    setLoyaltyError(null);
    setPointsBalance(null);
    setUsePoints(false);
    setLoyaltyLoading(true);
    try {
      const response = await fetch("/api/loyalty/balance", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          whatsapp,
          previousOrderNumber: previousOrderNumber.trim(),
        }),
      });
      const data = (await response.json()) as {
        points?: number;
        error?: string;
      };
      if (!response.ok || typeof data.points !== "number") {
        throw new Error(data.error ?? "Saldo poin tidak dapat diperiksa.");
      }
      setPointsBalance(data.points);
      if (data.points === 0) setLoyaltyError("Saldo poin Anda saat ini 0.");
    } catch (error) {
      setLoyaltyError(
        error instanceof Error
          ? error.message
          : "Saldo poin tidak dapat diperiksa."
      );
    } finally {
      setLoyaltyLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
      <div className="space-y-4">
        <section className="surface p-4 sm:p-5">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-ink-500">
            Data pemesan
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="customer-name">Nama lengkap</label>
              <input
                id="customer-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama Anda"
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
              />
              {fieldError(details, "name") && <FieldError text={fieldError(details, "name")} />}
            </div>
            <div>
              <label className="label" htmlFor="customer-wa">Nomor WhatsApp</label>
              <input
                id="customer-wa"
                className="input"
                value={whatsapp}
                onChange={(e) => {
                  setWhatsapp(e.target.value);
                  setPointsBalance(null);
                  setUsePoints(false);
                  setLoyaltyError(null);
                }}
                placeholder="08xxxxxxxxxx"
                required
                inputMode="tel"
                autoComplete="tel"
              />
              {fieldError(details, "whatsapp") && <FieldError text={fieldError(details, "whatsapp")} />}
            </div>
          </div>
        </section>

        <section className="surface p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-ink-500">
            <Coins className="h-4 w-4 text-brand-600" /> Poin loyalti
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-500">
            Dapatkan 10 poin per Rp1.000 belanja. Setiap 100 poin dapat
            ditukar menjadi diskon Rp1.000. Poin belanja masuk setelah pesanan
            selesai.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <label className="label" htmlFor="loyalty-order-number">
                Nomor pesanan sebelumnya
              </label>
              <input
                id="loyalty-order-number"
                className="input"
                value={previousOrderNumber}
                onChange={(event) => {
                  setPreviousOrderNumber(event.target.value);
                  setPointsBalance(null);
                  setUsePoints(false);
                  setLoyaltyError(null);
                }}
                placeholder="WF-YYMMDD-XXXX"
                maxLength={40}
              />
            </div>
            <button
              type="button"
              onClick={checkLoyaltyBalance}
              disabled={
                loyaltyLoading ||
                !whatsapp.trim() ||
                !previousOrderNumber.trim()
              }
              className="btn btn-outline"
            >
              {loyaltyLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Cek saldo"
              )}
            </button>
          </div>
          {pointsBalance !== null && pointsBalance > 0 && (
            <div className="mt-3 rounded-xl border border-brand-100 bg-brand-50 p-3">
              <p className="text-sm font-extrabold text-ink-900">
                Saldo Anda: {pointsBalance} poin
              </p>
              <label className="mt-2 flex cursor-pointer items-start gap-2 text-xs text-ink-700">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-brand-600"
                  checked={usePoints}
                  disabled={maxRedeemablePoints(pointsBalance, subtotal) === 0}
                  onChange={(event) => setUsePoints(event.target.checked)}
                />
                <span>
                  Gunakan hingga {maxRedeemablePoints(pointsBalance, subtotal)}{" "}
                  poin untuk diskon{" "}
                  {formatIDR(
                    discountForPoints(
                      maxRedeemablePoints(pointsBalance, subtotal)
                    )
                  )}
                  .
                </span>
              </label>
              {maxRedeemablePoints(pointsBalance, subtotal) === 0 && (
                <p className="mt-1 text-[0.68rem] text-ink-500">
                  Minimal subtotal Rp1.000 dan 100 poin untuk penukaran.
                </p>
              )}
            </div>
          )}
          {loyaltyError && (
            <p className="mt-2 text-xs font-semibold text-ink-500">
              {loyaltyError}
            </p>
          )}
        </section>

        {hasPhysicalItems && <section className="surface p-4 sm:p-5">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-ink-500">
            Metode pengambilan
          </h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {[
              ["pickup", "Ambil di toko", "Tanpa biaya kirim"],
              [
                "delivery",
                "Diantar kurir",
                deliveryFee > 0 ? formatIDR(deliveryFee) : "Ongkir dikonfirmasi",
              ],
            ].map(([value, title, sub]) => (
              <label
                key={value}
                className={`cursor-pointer rounded-xl border p-3 transition ${
                  shippingMethod === value
                    ? "border-brand-400 bg-brand-50"
                    : "border-ink-200 bg-white hover:border-brand-200"
                }`}
              >
                <input
                  type="radio"
                  name="shippingMethod"
                  value={value}
                  checked={shippingMethod === value}
                  onChange={() => setShippingMethod(value as "pickup" | "delivery")}
                  className="sr-only"
                />
                <p className="text-sm font-extrabold text-ink-900">{title}</p>
                <p className="mt-0.5 text-[0.7rem] text-ink-500">{sub}</p>
              </label>
            ))}
          </div>
          {shippingMethod === "delivery" && (
            <div className="mt-3">
              <label className="label" htmlFor="customer-address">Alamat pengiriman</label>
              <textarea
                id="customer-address"
                className="input min-h-20 resize-y"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Nama jalan, nomor rumah, kelurahan, kota, patokan."
                required
                minLength={10}
                maxLength={400}
                autoComplete="street-address"
              />
              {fieldError(details, "address") && <FieldError text={fieldError(details, "address")} />}
            </div>
          )}
        </section>}

        <section className="surface p-4 sm:p-5">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-ink-500">
            Metode pembayaran
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {paymentMethods.map(({ value, title }) => {
              const disabled =
                !midtransEnabled && (value === "qris" || value === "va");
              return (
                <label
                  key={value}
                  className={`rounded-xl border p-3 text-center transition ${
                    disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                  } ${
                    paymentMethod === value
                      ? "border-brand-400 bg-brand-50"
                      : "border-ink-200 bg-white hover:border-brand-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={value}
                    checked={paymentMethod === value}
                    disabled={disabled}
                    onChange={() => setPaymentMethod(value)}
                    className="sr-only"
                  />
                  <Wallet className="mx-auto h-4 w-4 text-brand-600" />
                  <p className="mt-1 text-xs font-extrabold text-ink-900">{title}</p>
                </label>
              );
            })}
          </div>
          <p className="hint">
            {midtransEnabled
              ? "Pembayaran QRIS dan Virtual Account diproses aman melalui Midtrans."
              : "Pembayaran QRIS dan Virtual Account belum tersedia. Silakan pilih tunai atau hubungi admin."}
          </p>
        </section>

        <section className="surface p-4 sm:p-5">
          <label className="label" htmlFor="order-notes">Catatan pesanan (opsional)</label>
          <textarea
            id="order-notes"
            className="input min-h-20 resize-y"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={500}
            placeholder="Contoh: ambil Sabtu pagi, mohon dikemas rapi."
          />
          {hasPrinting && (
            <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-brand-600"
                checked={agreeEstimate}
                onChange={(e) => setAgreeEstimate(e.target.checked)}
              />
              <span className="text-[0.72rem] leading-relaxed text-amber-900">
                Saya memahami harga percetakan bersifat estimasi dan dapat
                dikonfirmasi admin setelah spesifikasi/file diperiksa.
              </span>
            </label>
          )}
          {fieldError(details, "agreeEstimate") && (
            <FieldError text={fieldError(details, "agreeEstimate")} />
          )}
        </section>
      </div>

      <aside className="surface sticky top-24 p-4 sm:p-5">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-ink-500">
          Pesanan Anda
        </h2>
        <ul className="mt-3 max-h-72 space-y-2.5 overflow-y-auto pr-1">
          {items.map((item) => (
            <li key={item.key} className="flex justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="truncate font-bold text-ink-800">{item.name}</p>
                <p className="text-ink-400">
                  {item.quantity}x {item.variantName ? `${item.variantName}` : ""}
                </p>
                {item.printAnalysis && (
                  <p className="text-[0.65rem] text-ink-400">
                    {item.printAnalysis.pageCount} hlm · estimasi{" "}
                    {formatIDR(item.unitPrice)}/file
                  </p>
                )}
                {item.customization &&
                  Object.entries(item.customization)
                    .filter(([, value]) => value.trim())
                    .map(([key, value]) => (
                      <p
                        key={key}
                        className="mt-0.5 break-words text-[0.65rem] text-ink-500"
                      >
                        {item.customizationLabels?.[key] ??
                          key.replace(/_/g, " ")}
                        : {value}
                      </p>
                    ))}
              </div>
              <span className="shrink-0 font-semibold text-ink-700">
                {formatIDR(item.unitPrice * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-2 border-t border-ink-100 pt-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-500">Subtotal</dt>
            <dd className="font-bold text-ink-900">{formatIDR(subtotal)}</dd>
          </div>
          {pointsDiscount > 0 && (
            <div className="flex justify-between">
              <dt className="text-ink-500">Diskon poin ({pointsToRedeem} poin)</dt>
              <dd className="font-bold text-emerald-700">
                -{formatIDR(pointsDiscount)}
              </dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-ink-500">Ongkir</dt>
            <dd className="font-bold text-ink-900">{formatIDR(shippingCost)}</dd>
          </div>
          <div className="flex justify-between border-t border-ink-100 pt-2 text-base">
            <dt className="font-extrabold text-ink-950">Total</dt>
            <dd className="font-extrabold text-brand-700">{formatIDR(total)}</dd>
          </div>
        </dl>
        {requiresDp && (
          <div
            role="status"
            className="mt-3 rounded-xl border-2 border-amber-400 bg-amber-50 p-3.5 text-xs text-amber-950 shadow-md"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-amber-600 px-2.5 py-0.5 text-[0.65rem] font-extrabold uppercase tracking-wide text-white">
                Wajib DP 50%
              </span>
              <p className="font-extrabold">Info Pesanan DP</p>
            </div>
            <p className="mt-1.5 leading-relaxed">
              Pesanan Anda memerlukan{" "}
              <strong>DP 50% ({formatIDR(Math.ceil(subtotal * 0.5))})</strong>{" "}
              setelah pesanan dicek dan dikonfirmasi oleh admin. Sisa pembayaran
              dilunasi saat pesanan diambil atau diantar.
            </p>
          </div>
        )}
        {minOrder > 0 && subtotal < minOrder && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[0.7rem] font-semibold text-amber-800">
            Minimal belanja {formatIDR(minOrder)}.
          </p>
        )}
        {error && (
          <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-[0.72rem] font-semibold text-red-700">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary mt-4 w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Menyimpan pesanan…
            </>
          ) : (
            <>
              {requiresDp
                ? "Simpan & lanjut WhatsApp (Wajib DP 50%)"
                : "Simpan & lanjut WhatsApp"}{" "}
              <ExternalLink className="h-4 w-4" />
            </>
          )}
        </button>
        <p className="mt-3 text-center text-[0.65rem] leading-relaxed text-ink-400">
          Pesanan disimpan ke database sebelum WhatsApp dibuka. Status awal
          menunggu konfirmasi admin.
        </p>
      </aside>
    </form>
  );
}

function FieldError({ text }: { text?: string }) {
  if (!text) return null;
  return <p className="mt-1 text-[0.7rem] font-semibold text-red-600">{text}</p>;
}
