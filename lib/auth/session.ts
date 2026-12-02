import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { AdminSession } from "@/lib/types";

export const ADMIN_COOKIE = "wf_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 jam

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET belum diatur dengan benar.");
    }
    return "warung-faiz-development-only-secret-please-change";
  }
  return secret;
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromB64url(input: string): Buffer {
  return Buffer.from(input.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

function sign(payload: string): string {
  return b64url(createHmac("sha256", getSecret()).update(payload).digest());
}

export function createSessionToken(
  session: Omit<AdminSession, "expiresAt">
): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
  const payload = b64url(
    JSON.stringify({
      adminId: session.adminId,
      email: session.email,
      name: session.name,
      role: session.role,
      source: session.source,
      exp: Math.floor(expiresAt / 1000),
    })
  );
  return { token: `${payload}.${sign(payload)}`, expiresAt };
}

export function verifySessionToken(token: string | undefined): AdminSession | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  try {
    const expected = sign(payload);
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const raw = JSON.parse(fromB64url(payload).toString("utf8")) as {
      adminId?: string;
      email?: string;
      name?: string;
      role?: AdminSession["role"];
      source?: AdminSession["source"];
      exp?: number;
    };
    if (
      !raw.adminId ||
      !raw.email ||
      !raw.name ||
      !raw.role ||
      !raw.source ||
      !raw.exp
    ) {
      return null;
    }
    if (raw.exp * 1000 <= Date.now()) return null;
    return {
      adminId: raw.adminId,
      email: raw.email,
      name: raw.name,
      role: raw.role,
      source: raw.source,
      expiresAt: raw.exp * 1000,
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  return verifySessionToken(store.get(ADMIN_COOKIE)?.value);
}

export async function setAdminSessionCookie(
  session: Omit<AdminSession, "expiresAt">
): Promise<void> {
  const { token, expiresAt } = createSessionToken(session);
  const store = await cookies();
  store.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
}
