import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/server/http/handler";
import { unsubscribe } from "@/server/services/activity-emails";

const schema = z.object({ t: z.uuid(), k: z.enum(["follows", "messages"]) });

/**
 * Used by the /unsubscribe page and by mail apps' own "Unsubscribe" button (RFC 8058), which post
 * from their servers without an Origin header, so this doesn't go through `route()`. The secret
 * token in the link is what authorizes it, not a cookie.
 */
export async function POST(req: NextRequest) {
  try {
    const { t, k } = schema.parse(Object.fromEntries(req.nextUrl.searchParams));
    await unsubscribe(t, k);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return errorResponse(err);
  }
}
