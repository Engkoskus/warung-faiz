import type { Metadata } from "next";
import { getStoreSettings } from "@/lib/data/catalog";
import { CheckoutForm } from "@/components/storefront/checkout-form";
import { isMidtransConfigured } from "@/lib/payments/midtrans";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Isi data pesanan WARUNG FAIZ. Pesanan disimpan ke database sebelum WhatsApp dibuka.",
};

export default async function CheckoutPage() {
  const settings = await getStoreSettings();
  return (
    <div className="container-page py-6 sm:py-10">
      <h1 className="font-display text-3xl font-semibold text-ink-950 sm:text-4xl">
        Checkout
      </h1>
      <p className="mt-1.5 max-w-2xl text-sm text-ink-500">
        Tidak perlu membuat akun. Isi data di bawah, lalu konfirmasi pesanan
        melalui WhatsApp setelah pesanan tersimpan.
      </p>
      <div className="mt-6">
        <CheckoutForm
          deliveryFee={settings.deliveryFee}
          minOrder={settings.minOrder}
          midtransEnabled={isMidtransConfigured()}
        />
      </div>
    </div>
  );
}
