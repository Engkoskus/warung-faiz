import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getSql } from "@/lib/db";
import type { TeacherPartner } from "@/lib/types";

const COOKIE_NAME = "wf_teacher_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12;

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 characters.");
  }
  return value;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function tokenFor(partnerId: string): { value: string; expiresAt: number } {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = Buffer.from(JSON.stringify({ partnerId, expiresAt })).toString(
    "base64url"
  );
  return { value: `${payload}.${sign(payload)}`, expiresAt };
}

function verify(token?: string): string | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  try {
    const expected = Buffer.from(sign(payload));
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      return null;
    }
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { partnerId?: string; expiresAt?: number };
    if (
      !decoded.partnerId ||
      !decoded.expiresAt ||
      decoded.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return decoded.partnerId;
  } catch {
    return null;
  }
}

export async function setTeacherSession(partnerId: string): Promise<void> {
  const session = tokenFor(partnerId);
  const store = await cookies();
  store.set(COOKIE_NAME, session.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(session.expiresAt * 1000),
  });
}

export async function clearTeacherSession(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
}

export async function getCurrentTeacher(): Promise<TeacherPartner | null> {
  const store = await cookies();
  const partnerId = verify(store.get(COOKIE_NAME)?.value);
  if (!partnerId) return null;

  const sql = await getSql();
  const rows = await sql.query<Record<string, unknown>>(
    `select * from teacher_partners where id = $1 and status = 'approved' limit 1`,
    [partnerId]
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: String(row.id),
    fullName: String(row.fullName),
    whatsapp: String(row.whatsapp),
    schoolName: String(row.schoolName),
    schoolLevel: row.schoolLevel as TeacherPartner["schoolLevel"],
    schoolAddress: String(row.schoolAddress),
    subject: (row.subject as string | null) ?? null,
    email: (row.email as string | null) ?? null,
    status: row.status as TeacherPartner["status"],
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}
