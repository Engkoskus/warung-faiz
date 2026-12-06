import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getProducts, getStoreSettings } from "@/lib/data/catalog";
import {
  createFallbackReply,
  toChatProduct,
  type AssistantReply,
  type ChatAction,
} from "@/lib/chat/order-assistant";
import {
  assertTrustedOrigin,
  clientIp,
  jsonError,
  rateLimit,
  readJson,
} from "@/lib/server/http";
import { AppError } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const chatSchema = z.object({
  message: z.string().trim().min(1).max(500),
});

function cleanJson(value: string): unknown {
  const cleaned = value
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  return JSON.parse(cleaned) as unknown;
}

async function askExternalAI(
  message: string,
  catalog: ReturnType<typeof toChatProduct>[]
): Promise<AssistantReply | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const baseUrl = (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content:
            "Anda asisten pesanan WARUNG FAIZ. Gunakan hanya katalog berikut dan jangan mengarang stok/harga. Jawab dalam Bahasa Indonesia. Kembalikan JSON dengan bentuk {\"text\":\"...\",\"productIds\":[\"id\"],\"actions\":[{\"type\":\"add_to_cart\",\"productId\":\"id\",\"variantId\":\"id|null\",\"quantity\":1}]}. actions hanya untuk produk snack yang stoknya tersedia. Untuk percetakan, jangan tambahkan ke keranjang; arahkan membuka detail dan unggah file.",
        },
        {
          role: "user",
          content: `Pesan pelanggan: ${message}\nKatalog: ${JSON.stringify(catalog)}`,
        },
      ],
    }),
  });

  if (!response.ok) return null;
  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) return null;

  try {
    const parsed = cleanJson(content) as {
      text?: unknown;
      productIds?: unknown;
      actions?: unknown;
    };
    const text = typeof parsed.text === "string" ? parsed.text : null;
    if (!text) return null;

    const catalogById = new Map(catalog.map((product) => [product.id, product]));
    const productIds = Array.isArray(parsed.productIds)
      ? parsed.productIds.filter((id): id is string => typeof id === "string")
      : [];
    const validActions: ChatAction[] = Array.isArray(parsed.actions)
      ? parsed.actions
          .filter((action): action is Record<string, unknown> => Boolean(action && typeof action === "object"))
          .flatMap((action) => {
            const productId =
              typeof action.productId === "string" ? action.productId : "";
            const product = productId ? catalogById.get(productId) : null;
            const quantity = typeof action.quantity === "number" ? Math.max(1, Math.min(Math.floor(action.quantity), 99)) : 1;
            if (!product || product.kind !== "snack" || product.stock <= 0) return [];
            const variantId = typeof action.variantId === "string" ? action.variantId : null;
            return [{ type: "add_to_cart" as const, productId, variantId, quantity }];
          })
      : [];

    return {
      text,
      products: productIds
        .map((id) => catalogById.get(id))
        .filter((product): product is ReturnType<typeof toChatProduct> => Boolean(product)),
      actions: validActions,
    };
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const limit = rateLimit(`chat:${clientIp(request)}`, 30, 10 * 60 * 1000);
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Terlalu banyak pesan. Coba lagi beberapa saat." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
      );
    }

    const body = await readJson(request);
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("Pesan chat tidak valid.", 422);
    }

    const [products, settings] = await Promise.all([
      getProducts({ includeInactive: false }),
      getStoreSettings(),
    ]);

    let reply: AssistantReply;
    try {
      reply =
        (await askExternalAI(parsed.data.message, products.map(toChatProduct))) ??
        createFallbackReply(parsed.data.message, products, settings);
    } catch {
      reply = createFallbackReply(parsed.data.message, products, settings);
    }

    return NextResponse.json(reply, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return jsonError(error);
  }
}
