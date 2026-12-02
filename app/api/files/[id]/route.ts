import fs from "node:fs";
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

    if (access.redirectUrl) {
      return NextResponse.redirect(access.redirectUrl, {
        status: 302,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const data = await fs.promises.readFile(access.localPath as string);
    const safeName = access.file.originalName.replace(/["\r\n]/g, "_");
    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        "Content-Type": access.file.mimeType,
        "Content-Length": String(data.length),
        "Content-Disposition": `inline; filename="${safeName}"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
