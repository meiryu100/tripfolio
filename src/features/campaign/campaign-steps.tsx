"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { CAMPAIGN_PARAM, knownCampaign, stepForPath, type CampaignId, type CampaignStep } from "@/lib/campaign";

/**
 * Counts how far visitors from an ad get (src/lib/campaign.ts). The campaign is only kept in this
 * page's memory: nothing is stored in the browser and nothing identifies the visitor, so what's
 * counted is visits, not people. A visitor who reloads midway drops out of the count.
 */
let campaign: CampaignId | undefined;
let read = false;
const sent = new Set<CampaignStep>();

/** The ad this visit came from, if any. Browser only. */
export function currentCampaign() {
  if (read || typeof window === "undefined") return campaign;
  read = true;
  const params = new URLSearchParams(window.location.search);
  campaign = knownCampaign(params.get("utm_campaign")) ?? knownCampaign(params.get(CAMPAIGN_PARAM));
  // Reloading or coming back to the page isn't another visit.
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  const step = stepForPath(window.location.pathname);
  if (step && nav && nav.type !== "navigate") {
    sent.add(step);
    if (step === "register") sent.add("form");
  }
  return campaign;
}

/** Counts a step, once per visit, if the visit came from an ad. */
export function countCampaignStep(step: CampaignStep) {
  const id = currentCampaign();
  if (!id || sent.has(step)) return;
  sent.add(step);
  fetch("/api/campaign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ campaign: id, step }),
    keepalive: true, // still sent if they move on right away
  }).catch(() => {});
}

export function CampaignSteps() {
  const pathname = usePathname();
  useEffect(() => {
    currentCampaign(); // on every first page, before moving on drops it from the address (the confirm-email link)
    const step = stepForPath(pathname);
    if (step) countCampaignStep(step);
    if (step === "register") countCampaignStep("form");
  }, [pathname]);
  return null;
}
