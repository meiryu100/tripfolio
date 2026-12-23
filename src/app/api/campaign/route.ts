import { detectBot } from "@/lib/bots";
import { campaignStepSchema } from "@/lib/validation";
import { parseBody, route } from "@/server/http/handler";
import { recordCampaignStep } from "@/server/services/campaign-steps";

/** One step of an ad visit (src/features/campaign). Counted as a total: no user, IP or cookie is saved. */
export const POST = route({ auth: false }, async ({ req, session }) => {
  const { campaign, step } = await parseBody(req, campaignStepSchema);
  const userAgent = req.headers.get("user-agent");
  // Members who click the ad aren't new visitors, and onboarding is only reached (and finished) signed in.
  if (detectBot(userAgent) || Boolean(session) !== (step === "onboarding" || step === "done")) return;
  await recordCampaignStep(campaign, step, userAgent);
});
