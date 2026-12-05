import { NextResponse, type NextRequest } from "next/server";
import { AppError, isAppError } from "@/lib/errors";

const buckets = new Map<string, { count: number; resetAt: number }>();

export function clientIp(request: NextRequest | Request): string {
  const headers = request.headers;
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return headers.get("x-real-ip") ?? "local";
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): { ok: boolean; remaining: number; retryAfter: number } {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfter: 0 };
  }
  if (current.count >= limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfter: Math.ceil((current.resetAt - now) / 1000),
    };
  }
  current.count += 1;
  return { ok: true, remaining: limit - current.count, retryAfter: 0 };
}

export function assertTrustedOrigin(request: NextRequest | Request): void {
  const origin = request.headers.get("origin");
  if (!origin) {
    if (process.env.NODE_ENV === "production") {
      throw new AppError("Permintaan tidak memiliki origin yang valid.", 403);
    }
    return;
  }
  const candidates = [
    request.headers.get("host")
      ? `${new URL(request.url).protocol}//${request.headers.get("host")}`
      : null,
    process.env.NEXT_PUBLIC_SITE_URL ?? null,
  ].filter(Boolean);
  if (!candidates.includes(origin)) {
    throw new AppError("Origin permintaan tidak diizinkan.", 403);
  }
}

export function jsonError(error: unknown): NextResponse {
  if (isAppError(error)) {
    return NextResponse.json(
      { error: error.message, code: error.code, details: error.details },
      { status: error.status }
    );
  }
  console.error("[api] unhandled error", error);
  return NextResponse.json(
    { error: "Terjadi kendala pada server. Silakan coba lagi." },
    { status: 500 }
  );
}

export async function readJson<T = unknown>(
  request: NextRequest | Request
): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new AppError("Format permintaan tidak valid.", 400);
  }
}

export function noStoreHeaders(): HeadersInit {
  return {
    "Cache-Control": "no-store, max-age=0",
  };
}
