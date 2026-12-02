import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { getSql } from "@/lib/db";
import type { AdminUser } from "@/lib/types";
import { DUMMY_PASSWORD_HASH, verifyPassword } from "./password";
import { getAdminSession } from "./session";

export interface AuthResult {
  user: AdminUser;
  source: "local" | "supabase";
}

export function isSupabaseAuthConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

function mapAdmin(row: Record<string, unknown>): AdminUser | null {
  if (!row?.id || !row?.email) return null;
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name ?? "Admin"),
    role: (row.role as AdminUser["role"]) ?? "admin",
    isActive: Boolean(row.isActive),
    lastLoginAt: (row.lastLoginAt as string | null) ?? null,
    createdAt: String(row.createdAt ?? ""),
    updatedAt: String(row.updatedAt ?? ""),
  };
}

export async function authenticateAdmin(
  emailInput: string,
  password: string
): Promise<{ result: AuthResult | null; error?: string }> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !password) return { result: null, error: "Email dan password wajib diisi." };

  const sql = await getSql();

  if (isSupabaseAuthConfigured()) {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL as string,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }
    );

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.user) {
      return { result: null, error: "Email atau password salah." };
    }

    const rows = await sql.query<Record<string, unknown>>(
      `select * from admin_users where lower(email) = $1 and is_active = true limit 1`,
      [email]
    );
    const admin = rows[0] ? mapAdmin(rows[0]) : null;
    if (!admin || admin.id !== data.user.id) {
      return {
        result: null,
        error:
          "Akun ini belum dipetakan sebagai admin WARUNG FAIZ. Hubungi pemilik toko.",
      };
    }
    await sql.query(
      `update admin_users set last_login_at = now(), updated_at = now() where id = $1`,
      [admin.id]
    );
    return { result: { user: admin, source: "supabase" } };
  }

  // Mode lokal / self-hosted: verifikasi password hash di tabel admin_users.
  const rows = await sql.query<Record<string, unknown>>(
    `select * from admin_users where lower(email) = $1 limit 1`,
    [email]
  );
  const row = rows[0];
  if (!row) {
    verifyPassword(password, DUMMY_PASSWORD_HASH);
    return { result: null, error: "Email atau password salah." };
  }
  const stored = row.passwordHash ? String(row.passwordHash) : null;
  if (!verifyPassword(password, stored) || !row.isActive) {
    return { result: null, error: "Email atau password salah." };
  }
  const admin = mapAdmin(row);
  if (!admin) return { result: null, error: "Akun admin tidak valid." };
  await sql.query(
    `update admin_users set last_login_at = now(), updated_at = now() where id = $1`,
    [admin.id]
  );
  return { result: { user: admin, source: "local" } };
}

export async function getCurrentAdmin(): Promise<{
  session: NonNullable<Awaited<ReturnType<typeof getAdminSession>>>;
  user: AdminUser;
} | null> {
  const session = await getAdminSession();
  if (!session) return null;

  // Sesi lokal tidak boleh dipakai ketika mode Supabase Auth aktif.
  if (isSupabaseAuthConfigured() && session.source !== "supabase") return null;
  if (!isSupabaseAuthConfigured() && session.source !== "local") return null;

  const sql = await getSql();
  const rows = await sql.query<Record<string, unknown>>(
    `select * from admin_users where id = $1 and is_active = true limit 1`,
    [session.adminId]
  );
  const user = rows[0] ? mapAdmin(rows[0]) : null;
  if (!user || user.email.toLowerCase() !== session.email.toLowerCase()) {
    return null;
  }
  return { session, user };
}

export async function requireAdmin() {
  const current = await getCurrentAdmin();
  if (!current) redirect("/admin/login");
  return current;
}

export async function requireOwner() {
  const current = await requireAdmin();
  if (current.user.role !== "owner") redirect("/admin?error=forbidden");
  return current;
}
