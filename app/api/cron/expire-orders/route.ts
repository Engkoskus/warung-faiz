import { NextResponse, type NextRequest } from "next/server";
import { expireUnpaidOrders } from "@/lib/data/orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Membatalkan pesanan QRIS/Transfer yang belum dibayar > 24 jam.
// Dipanggil oleh Vercel Cron (lihat vercel.json), dilindungi CRON_SECRET.
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await expireUnpaidOrders();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("[cron/expire-orders]", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
