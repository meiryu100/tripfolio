import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/server/env";
import { sendHeldActivityEmails } from "@/server/services/activity-emails";

/** Daily, run by Vercel Cron (vercel.json) with "Authorization: Bearer <CRON_SECRET>", like the weekly email. */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  if (!env.cronSecret || req.headers.get("authorization") !== `Bearer ${env.cronSecret}`) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Not allowed." } }, { status: 401 });
  }
  const result = await sendHeldActivityEmails();
  console.info("Activity emails:", result);
  return NextResponse.json(result);
}
