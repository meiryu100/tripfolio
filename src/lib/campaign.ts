/**
 * The ads whose path we count for the admin page: home page → /register → signed up → /onboarding → done.
 * Newest first; the admin page shows the first one. Only campaigns listed here are counted, so a
 * made-up utm_campaign can't fill the table. To count a new ad, add its utm_campaign on top.
 */
export const CAMPAIGNS = [
  {
    id: "fb-ad-2026-12-social",
    name: "פייסבוק: רשת חברתית למטיילים",
    // The ad started on Dec 22 at 21:58, but we only count since Dec 23 around 19:00 (Israel time).
    // Copied by hand from Vercel Analytics, filtered by this utm_campaign. Its register number is a
    // minimum: moving from the home page to /register drops the utm tags. Onboarding isn't known.
    earlier: { landingByDay: { "2026-12-22": 9, "2026-12-23": 67 }, registerAtLeast: 2 },
  },
] as const satisfies readonly { id: string; name: string; earlier?: EarlierVisits }[];

/** Visitors an ad brought before we counted it ourselves. Days are Israel time. */
export interface EarlierVisits {
  landingByDay: Record<string, number>;
  registerAtLeast: number;
}

export type CampaignId = (typeof CAMPAIGNS)[number]["id"];
/**
 * What visitors do on /register, once per visit each. "form" is seeing the page: the same visits as
 * "register", counted again because these started later and need their own total to compare with.
 * "form_start" is typing anything or pressing either button.
 */
export const FORM_STEPS = ["form", "form_start", "press_email", "press_google", "form_error", "error_email", "error_password", "error_other"] as const;
export type FormStep = (typeof FORM_STEPS)[number];
/** Steps the browser reports. "done" is finishing (or skipping through) onboarding. */
export const CAMPAIGN_STEPS = ["landing", "register", ...FORM_STEPS, "onboarding", "done"] as const;
/** Plus the ones the server counts when it creates the account. Email sign-ups still have to click the link we send. */
export type CampaignStep = (typeof CAMPAIGN_STEPS)[number] | "signup_email" | "signup_google";

/** Carries the campaign through full page loads (Google sign-in, the confirm-email link). */
export const CAMPAIGN_PARAM = "c";

export const knownCampaign = (v: string | null | undefined): CampaignId | undefined => CAMPAIGNS.find((c) => c.id === v?.trim().toLowerCase())?.id;

export function stepForPath(pathname: string): (typeof CAMPAIGN_STEPS)[number] | undefined {
  if (pathname === "/") return "landing";
  if (pathname === "/register") return "register";
  if (pathname === "/onboarding") return "onboarding";
}
