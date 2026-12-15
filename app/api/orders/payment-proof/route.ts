import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { submitPaymentProof } from "@/lib/data/orders";
import { AppError } from "@/lib/errors";
import {
  assertTrustedOrigin,
  clientIp,
  jsonError,
  rateLimit,
  readJson,
} from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  orderNumber: z.string().trim().min(3).max(40),
  token: z.string().trim().min(8).max(200),
  fileId: z.string().trim().min(8).max(80),
});

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const limit = rateLimit(`payproof:${clientIp(request)}`, 10, 10 * 60 * 1000);
    if (!limit.ok) {
      throw new AppError("Terlalu banyak percobaan. Coba lagi nanti.", 429);
    }
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) throw new AppError("Data tidak lengkap.", 422);
    await submitPaymentProof(
      parsed.data.orderNumber,
      parsed.data.token,
      parsed.data.fileId
    );
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}
