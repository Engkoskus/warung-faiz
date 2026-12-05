import { NextResponse, type NextRequest } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { getSql } from "@/lib/db";
import { AppError } from "@/lib/errors";
import {
  assertTrustedOrigin,
  clientIp,
  jsonError,
  noStoreHeaders,
  rateLimit,
  readJson,
} from "@/lib/server/http";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const subscriptionSchema = z.object({
  endpoint: z
    .string()
    .url()
    .max(2048)
    .refine((value) => value.startsWith("https://"), "Endpoint harus HTTPS."),
  keys: z.object({
    p256dh: z.string().min(64).max(256).regex(/^[A-Za-z0-9_-]+$/),
    auth: z.string().min(16).max(256).regex(/^[A-Za-z0-9_-]+$/),
  }),
});

async function authenticatedAdminId(): Promise<string> {
  const current = await getCurrentAdmin();
  if (!current) throw new AppError("Sesi admin tidak valid.", 401, "UNAUTHORIZED");
  return current.user.id;
}

function isPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
      process.env.VAPID_PRIVATE_KEY &&
      process.env.VAPID_SUBJECT
  );
}

export async function GET() {
  try {
    await authenticatedAdminId();
    return NextResponse.json(
      {
        publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null,
        pushAvailable: isPushConfigured(),
      },
      { headers: noStoreHeaders() }
    );
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const adminId = await authenticatedAdminId();
    const limit = rateLimit(`admin-push:${clientIp(request)}`, 10, 10 * 60 * 1000);
    if (!limit.ok) throw new AppError("Coba lagi beberapa saat.", 429);
    if (!isPushConfigured()) {
      throw new AppError(
        "Notifikasi push belum dikonfigurasi di server.",
        503,
        "PUSH_NOT_CONFIGURED"
      );
    }

    const parsed = subscriptionSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      throw new AppError(
        "Data langganan notifikasi tidak valid.",
        422,
        "VALIDATION_ERROR"
      );
    }

    const sql = await getSql();
    await sql.query(
      `insert into admin_push_subscriptions (admin_id, endpoint, p256dh, auth)
       values ($1, $2, $3, $4)
       on conflict (endpoint) do update
         set admin_id = excluded.admin_id,
             p256dh = excluded.p256dh,
             auth = excluded.auth,
             updated_at = now()`,
      [
        adminId,
        parsed.data.endpoint,
        parsed.data.keys.p256dh,
        parsed.data.keys.auth,
      ]
    );
    return NextResponse.json({ subscribed: true }, { headers: noStoreHeaders() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const adminId = await authenticatedAdminId();
    const parsed = z
      .object({ endpoint: subscriptionSchema.shape.endpoint })
      .safeParse(await readJson(request));
    if (!parsed.success) {
      throw new AppError(
        "Endpoint langganan tidak valid.",
        422,
        "VALIDATION_ERROR"
      );
    }

    const sql = await getSql();
    await sql.query(
      "delete from admin_push_subscriptions where admin_id = $1 and endpoint = $2",
      [adminId, parsed.data.endpoint]
    );
    return NextResponse.json({ subscribed: false }, { headers: noStoreHeaders() });
  } catch (error) {
    return jsonError(error);
  }
}
