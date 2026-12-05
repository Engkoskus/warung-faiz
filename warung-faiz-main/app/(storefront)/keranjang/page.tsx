import type { Metadata } from "next";
import { getStoreSettings } from "@/lib/data/catalog";
import { CartView } from "@/components/storefront/cart-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Keranjang",
  description: "Periksa produk di keranjang WARUNG FAIZ sebelum checkout.",
};

export default async function CartPage() {
  const settings = await getStoreSettings();
  return (
    <div className="container-page py-6 sm:py-10">
      <h1 className="font-display text-3xl font-semibold text-ink-950 sm:text-4xl">
        Keranjang belanja
      </h1>
      <p className="mt-1.5 text-sm text-ink-500">
        Periksa jumlah dan catatan sebelum melanjutkan ke checkout.
      </p>
      <div className="mt-6">
        <CartView deliveryFee={settings.deliveryFee} minOrder={settings.minOrder} />
      </div>
    </div>
  );
}
