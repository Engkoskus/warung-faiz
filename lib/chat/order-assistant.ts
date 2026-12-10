import type { Product, ProductKind, StoreSettings } from "@/lib/types";
import { formatIDR } from "@/lib/utils";

export interface ChatAction {
  type: "add_to_cart";
  productId: string;
  variantId: string | null;
  quantity: number;
}

export interface ChatProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  kind: ProductKind;
  categoryName?: string;
  price: number;
  unit: string;
  imageUrl: string | null;
  stock: number;
  minOrder: number;
  variants: Array<{
    id: string;
    name: string;
    priceDelta: number;
    stock: number;
  }>;
}

export interface AssistantReply {
  text: string;
  products: ChatProduct[];
  actions: ChatAction[];
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractQuantity(message: string): number {
  const match = message.match(/(?:^|\s)(\d{1,2})(?:\s*(?:pcs|buah|pack|kotak|bungkus|x))?(?:\s|$)/i);
  const quantity = match ? Number(match[1]) : 1;
  return Math.max(1, Math.min(Number.isInteger(quantity) ? quantity : 1, 99));
}

export function toChatProduct(product: Product): ChatProduct {
  const stock = product.kind === "digital_invitation"
    ? 1
    : product.variants.length
    ? product.variants.filter((variant) => variant.isActive).reduce((sum, variant) => sum + variant.stock, 0)
    : product.stock;

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    kind: product.kind,
    categoryName: product.categoryName,
    price: product.price,
    unit: product.unit,
    imageUrl: product.imageUrl,
    stock,
    minOrder: product.minOrder,
    variants: product.variants
      .filter((variant) => variant.isActive)
      .map((variant) => ({
        id: variant.id,
        name: variant.name,
        priceDelta: variant.priceDelta,
        stock: variant.stock,
      })),
  };
}

export function findProductMatches(
  message: string,
  products: Product[]
): Product[] {
  const search = normalize(message);
  if (!search) return [];

  return products
    .filter(
      (product) => product.isActive && product.kind !== "digital_invitation"
    )
    .map((product) => {
      const name = normalize(product.name);
      const category = normalize(product.categoryName ?? "");
      let score = 0;
      if (search.includes(name)) score += 100;
      if (name && name.split(" ").filter((word) => word.length >= 3).every((word) => search.includes(word))) {
        score += 60;
      }
      if (category && search.includes(category)) score += 35;
      for (const word of search.split(" ").filter((item) => item.length >= 3)) {
        if (name.includes(word)) score += 12;
      }
      return { product, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.product)
    .slice(0, 5);
}

export function createFallbackReply(
  message: string,
  products: Product[],
  settings: StoreSettings
): AssistantReply {
  const normalized = normalize(message);
  const matches = findProductMatches(normalized, products);
  const wantsAdd = /\b(tambah|masukkan|pesan|beli|mau)\b/.test(normalized);
  const asksPrinting = /\b(cetak|fotokopi|print|jilid|printout|dokumen|kertas)\b/.test(normalized);
  const asksSnacks = /\b(camilan|snack|jajan|kue|minuman)\b/.test(normalized);
  const asksStore = /\b(alamat|lokasi|buka|jam|operasional|ongkir|kirim|antar)\b/.test(normalized);

  if (asksStore) {
    return {
      text: `${settings.address ? `Lokasi kami: ${settings.address}. ` : ""}${settings.operationalHours ? `Jam operasional ${settings.operationalHours}. ` : ""}${settings.deliveryFee > 0 ? `Ongkir mulai ${formatIDR(settings.deliveryFee)}.` : "Pengambilan dan pengiriman dapat dikonfirmasi saat checkout."}`,
      products: [],
      actions: [],
    };
  }

  if (wantsAdd && matches.length > 0) {
    const first = matches[0];
    if (first.kind === "printing") {
      return {
        text: `Untuk ${first.name}, silakan buka detail produk agar Anda bisa memilih varian dan mengunggah file cetak.`,
        products: [toChatProduct(first)],
        actions: [],
      };
    }

    const stock = first.variants.length
      ? first.variants.filter((variant) => variant.isActive).reduce((sum, variant) => sum + variant.stock, 0)
      : first.stock;
    if (stock <= 0) {
      return {
        text: `${first.name} sedang habis stok.`,
        products: [toChatProduct(first)],
        actions: [],
      };
    }

    const quantity = extractQuantity(message);
    const activeVariant = first.variants.find((variant) => variant.isActive && variant.stock > 0);
    const variantId = first.variants.length > 0 ? activeVariant?.id ?? null : null;
    if (first.variants.length > 0 && !activeVariant) {
      return {
        text: `Varian ${first.name} sedang habis stok.`,
        products: [toChatProduct(first)],
        actions: [],
      };
    }

    return {
      text: `${quantity}x ${first.name} sudah siap dimasukkan ke keranjang.`,
      products: [toChatProduct(first)],
      actions: [{
        type: "add_to_cart",
        productId: first.id,
        variantId,
        quantity: Math.min(quantity, 99),
      }],
    };
  }

  if (asksPrinting) {
    const matchesPrinting = products.filter((product) => product.isActive && product.kind === "printing").slice(0, 5);
    return {
      text: matchesPrinting.length
        ? "Pilih layanan percetakan berikut. Detail produk tersedia untuk memilih opsi dan mengunggah file."
        : "Saat ini belum ada layanan percetakan aktif.",
      products: matchesPrinting.map(toChatProduct),
      actions: [],
    };
  }

  if (asksSnacks) {
    const matchesSnacks = products.filter((product) => product.isActive && product.kind === "snack").slice(0, 5);
    return {
      text: matchesSnacks.length
        ? "Ini beberapa camilan yang tersedia. Anda bisa mengetik misalnya “tambah 2 [nama produk]”."
        : "Saat ini belum ada camilan aktif.",
      products: matchesSnacks.map(toChatProduct),
      actions: [],
    };
  }

  if (matches.length > 0) {
    return {
      text: "Saya menemukan produk yang cocok:",
      products: matches.map(toChatProduct),
      actions: [],
    };
  }

  if (/^(halo|hai|hi|hello|selamat)/.test(normalized)) {
    return {
      text: "Halo! Saya asisten pesanan WARUNG FAIZ. Mau cari camilan atau layanan percetakan?",
      products: [],
      actions: [],
    };
  }

  return {
    text: "Saya belum menemukan produk itu. Coba sebutkan nama produk, atau tulis “camilan”, “percetakan”, atau “alamat toko”.",
    products: [],
    actions: [],
  };
}
