import type { CartLine, OrderItem, Product } from "@/lib/types";

export interface ReorderLine extends Omit<CartLine, "key"> {}

export interface ReorderResolution {
  line: ReorderLine | null;
  reason?: string;
  quantityAdjusted?: boolean;
}

export function resolveReorderLine(
  item: OrderItem,
  product: Product | null
): ReorderResolution {
  if (!product || !product.isActive) {
    return { line: null, reason: `${item.productName} tidak lagi tersedia.` };
  }

  const variant = item.variantId
    ? product.variants.find((candidate) => candidate.id === item.variantId)
    : null;

  if (item.variantId && !variant) {
    return {
      line: null,
      reason: `Varian ${item.variantName ?? item.productName} tidak lagi tersedia.`,
    };
  }
  if (!item.variantId && product.variants.length > 0) {
    return {
      line: null,
      reason: `${product.name} kini memerlukan pilihan varian.`,
    };
  }

  const stock =
    product.kind === "digital_invitation" ? 1 : variant?.stock ?? product.stock;
  if (stock <= 0) {
    return { line: null, reason: `${product.name} sedang habis.` };
  }

  const quantity = Math.min(item.quantity, stock, 99);
  return {
    line: {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      kind: product.kind,
      imageUrl: product.imageUrl,
      unit: product.unit,
      basePrice: product.price,
      unitPrice: product.price + (variant?.priceDelta ?? 0),
      quantity,
      variantId: variant?.id ?? null,
      variantName: variant?.name ?? null,
      ...(product.kind === "printing" && Object.keys(item.printingSpec).length > 0
        ? { printingSpec: item.printingSpec }
        : {}),
      ...(product.kind === "digital_invitation" && item.customization.length > 0
        ? {
            customization: Object.fromEntries(
              item.customization.map((answer) => [answer.key, answer.value])
            ),
            customizationLabels: Object.fromEntries(
              item.customization.map((answer) => [answer.key, answer.label])
            ),
          }
        : {}),
      note: item.note ?? undefined,
      uploadId: null,
      uploadName: null,
      stock,
    },
    quantityAdjusted: quantity < item.quantity,
  };
}
