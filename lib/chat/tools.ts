import { z } from "zod";
import {
  findProductMatches,
  toChatProduct,
  type ChatAction,
  type ChatProduct,
} from "@/lib/chat/order-assistant";
import type { Product, StoreSettings } from "@/lib/types";

export const ORDER_ASSISTANT_TOOLS = [
  {
    type: "function",
    function: {
      name: "search_products",
      description:
        "Cari produk toko berdasarkan nama, kategori, atau kebutuhan pelanggan. Gunakan sebelum merekomendasikan produk atau harga.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Nama produk, kategori, atau kata kunci pencarian.",
          },
          kind: {
            type: "string",
            enum: ["printing", "snack", "any"],
            description: "Jenis produk, atau any untuk semua jenis.",
          },
        },
        required: ["query"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_store_info",
      description:
        "Ambil informasi toko seperti alamat, jam buka, ongkir, dan minimum pesanan.",
      parameters: {
        type: "object",
        properties: {},
        required: [],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_to_cart",
      description:
        "Siapkan penambahan produk camilan ke keranjang. Hanya gunakan jika pelanggan secara jelas meminta untuk membeli atau menambahkan produk.",
      parameters: {
        type: "object",
        properties: {
          productId: {
            type: "string",
            description: "ID produk dari hasil search_products.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 99,
          },
          variantId: {
            type: "string",
            description: "ID varian dari hasil search_products jika diperlukan.",
          },
        },
        required: ["productId", "quantity"],
        additionalProperties: false,
      },
    },
  },
] as const;

const searchSchema = z.object({
  query: z.string().trim().min(1).max(100),
  kind: z.enum(["printing", "snack", "any"]).optional(),
});

const addSchema = z.object({
  productId: z.string().trim().min(1).max(80),
  quantity: z.number().int().min(1).max(99),
  variantId: z.string().trim().min(1).max(80).optional(),
});

export interface ChatToolResult {
  content: string;
  products: ChatProduct[];
  action?: ChatAction;
}

function serializedResult(value: unknown): string {
  return JSON.stringify(value);
}

function userClearlyWantsToOrder(message: string): boolean {
  return /\b(tambah(?:kan)?|masukkan|masukin|beli|pesan|order)\b/i.test(
    message
  );
}

export function executeOrderAssistantTool(
  name: string,
  rawArguments: string,
  userMessage: string,
  products: Product[],
  settings: StoreSettings
): ChatToolResult {
  let args: unknown;
  try {
    args = JSON.parse(rawArguments) as unknown;
  } catch {
    return {
      content: serializedResult({
        ok: false,
        message: "Argumen fungsi bukan JSON valid.",
      }),
      products: [],
    };
  }

  if (name === "search_products") {
    const parsed = searchSchema.safeParse(args);
    if (!parsed.success) {
      return {
        content: serializedResult({
          ok: false,
          message: "Kata kunci pencarian tidak valid.",
        }),
        products: [],
      };
    }

    const matches = findProductMatches(parsed.data.query, products).filter(
      (product) =>
        !parsed.data.kind ||
        parsed.data.kind === "any" ||
        product.kind === parsed.data.kind
    );
    const resultProducts = matches.map(toChatProduct);
    return {
      content: serializedResult({
        ok: true,
        products: resultProducts.map(
          ({ id, name, kind, categoryName, price, unit, stock, minOrder, variants }) => ({
            id,
            name,
            kind,
            categoryName,
            price,
            unit,
            stock,
            minOrder,
            variants,
          })
        ),
      }),
      products: resultProducts,
    };
  }

  if (name === "get_store_info") {
    return {
      content: serializedResult({
        ok: true,
        storeName: settings.storeName,
        address: settings.address,
        operationalHours: settings.operationalHours,
        deliveryFee: settings.deliveryFee,
        minOrder: settings.minOrder,
        whatsapp: settings.whatsapp,
      }),
      products: [],
    };
  }

  if (name === "add_to_cart") {
    if (!userClearlyWantsToOrder(userMessage)) {
      return {
        content: serializedResult({
          ok: false,
          message:
            "Pelanggan belum jelas meminta untuk membeli atau menambah produk. Tanyakan konfirmasi terlebih dahulu.",
        }),
        products: [],
      };
    }

    const parsed = addSchema.safeParse(args);
    if (!parsed.success) {
      return {
        content: serializedResult({
          ok: false,
          message: "Produk, jumlah, atau varian tidak valid.",
        }),
        products: [],
      };
    }

    const product = products.find(
      (candidate) =>
        candidate.id === parsed.data.productId && candidate.isActive
    );
    if (!product) {
      return {
        content: serializedResult({
          ok: false,
          message: "Produk tidak tersedia di katalog.",
        }),
        products: [],
      };
    }

    if (product.kind !== "snack") {
      return {
        content: serializedResult({
          ok: false,
          message:
            "Produk percetakan tidak bisa ditambahkan langsung. Arahkan pelanggan ke halaman detail untuk memilih spesifikasi dan mengunggah file.",
        }),
        products: [toChatProduct(product)],
      };
    }

    const activeVariants = product.variants.filter((variant) => variant.isActive);
    let variant =
      activeVariants.length > 0
        ? activeVariants.find(
            (candidate) => candidate.id === parsed.data.variantId
          )
        : null;
    if (activeVariants.length > 0 && !variant) {
      if (activeVariants.length === 1 && !parsed.data.variantId) {
        variant = activeVariants[0];
      } else {
        return {
          content: serializedResult({
            ok: false,
            message: "Pelanggan perlu memilih varian produk terlebih dahulu.",
            variants: activeVariants.map(({ id, name, stock, priceDelta }) => ({
              id,
              name,
              stock,
              priceDelta,
            })),
          }),
          products: [toChatProduct(product)],
        };
      }
    }

    const stock = variant?.stock ?? product.stock;
    if (stock <= 0) {
      return {
        content: serializedResult({
          ok: false,
          message: `${product.name} sedang habis stok.`,
        }),
        products: [toChatProduct(product)],
      };
    }

    const quantity = Math.min(
      Math.max(parsed.data.quantity, product.minOrder),
      stock,
      99
    );
    const action: ChatAction = {
      type: "add_to_cart",
      productId: product.id,
      variantId: variant?.id ?? null,
      quantity,
    };

    return {
      content: serializedResult({
        ok: true,
        message: `${quantity} ${product.unit} ${product.name} siap ditambahkan ke keranjang.`,
        action,
      }),
      products: [toChatProduct(product)],
      action,
    };
  }

  return {
    content: serializedResult({
      ok: false,
      message: "Fungsi tidak dikenal.",
    }),
    products: [],
  };
}
