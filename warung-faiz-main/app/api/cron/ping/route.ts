import { NextResponse, type NextRequest } from "next/server";
import { getSql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Cron job: ping database Supabase setiap hari agar tidak di-pause.
// Dipanggil otomatis oleh Vercel Cron sesuai jadwal di vercel.json.
// Dilindungi dengan CRON_SECRET agar tidak bisa dipanggil sembarangan.

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sql = await getSql();
    const result = await sql.query<{ now: string }>("select now() as now");
    const serverTime = result[0]?.now ?? "unknown";

    console.log(`[cron/ping] Supabase aktif — ${serverTime}`);

    return NextResponse.json(
      {
        ok: true,
        message: "Supabase aktif",
        serverTime,
        checkedAt: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[cron/ping] Gagal ping Supabase:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
