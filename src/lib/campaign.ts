/**
 * The ads whose path to sign-up we count for the admin page: home page → /register → /onboarding.
 * Newest first; the admin page shows the first one. Only campaigns listed here are counted, so a
 * made-up utm_campaign can't fill the table. To count a new ad, add its utm_campaign on top.
 */
export const CAMPAIGNS = [{ id: "fb-ad-2026-12-social", name: "פייסבוק: רשת חברתית למטיילים" }] as const;

export type CampaignId = (typeof CAMPAIGNS)[number]["id"];
export const CAMPAIGN_STEPS = ["landing", "register", "onboarding"] as const;
export type CampaignStep = (typeof CAMPAIGN_STEPS)[number];

/** Carries the campaign through full page loads (Google sign-in, the confirm-email link). */
export const CAMPAIGN_PARAM = "c";

export const knownCampaign = (v: string | null | undefined): CampaignId | undefined => CAMPAIGNS.find((c) => c.id === v?.trim().toLowerCase())?.id;

export function stepForPath(pathname: string): CampaignStep | undefined {
  if (pathname === "/") return "landing";
  if (pathname === "/register") return "register";
  if (pathname === "/onboarding") return "onboarding";
}
