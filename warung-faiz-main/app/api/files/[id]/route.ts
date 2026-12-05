import { NextResponse, type NextRequest } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { getFileForAuthorizedAccess } from "@/lib/storage";
import { jsonError } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const current = await getCurrentAdmin();
    const search = request.nextUrl.searchParams;
    const access = await getFileForAuthorizedAccess(id, {
      isAdmin: Boolean(current),
      orderNumber: search.get("order"),
      orderToken: search.get("token"),
    });

    // Redirect ke signed URL Supabase Storage (berlaku 5 menit)
    return NextResponse.redirect(access.signedUrl, { status: 302 });
  } catch (error) {
    return jsonError(error);
  }
}
