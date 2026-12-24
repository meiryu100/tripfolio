"use client";

import { useSyncExternalStore } from "react";
import { trackClick } from "@/components/analytics";
import { useProviders } from "@/features/auth/api";
import { countCampaignStep, currentCampaign } from "@/features/campaign/campaign-steps";
import { CAMPAIGN_PARAM, stepForPath } from "@/lib/campaign";

const buttonClass =
  "flex h-12 w-full items-center justify-center gap-3 rounded-full text-[15px] font-bold shadow-soft transition duration-200 active:shadow-pressed";

const noSubscribe = () => () => {};
/** The browser inside the Facebook, Messenger or Instagram app, where links from our ads open. */
const inMetaApp = () => /FBAN|FBAV|FB_IAB|Instagram/i.test(navigator.userAgent);

/**
 * "Continue with Google", shown only when Google is configured on the server, with an "or" divider
 * between it and the email form. Put one above the form and one below: only one shows. Google comes
 * first, except inside Facebook's and Instagram's apps, where people usually aren't signed in to
 * Google and would have to type its password. `invite` (a username) keeps an invite through sign-in.
 */
export function SocialButtons({ place, verb = "Continue", invite }: { place: "above" | "below"; verb?: string; invite?: string | null }) {
  const emailFirst = useSyncExternalStore(noSubscribe, inMetaApp, () => false);
  const { data } = useProviders();
  if (!data?.google || emailFirst !== (place === "below")) return null;
  const campaign = currentCampaign();
  const params = new URLSearchParams({ ...(invite && { ref: invite }), ...(campaign && { [CAMPAIGN_PARAM]: campaign }) }).toString();
  const query = params && `?${params}`;
  const press = () => {
    trackClick("google");
    if (stepForPath(window.location.pathname) !== "register") return; // the login page has this button too
    countCampaignStep("form_start");
    countCampaignStep("press_google");
  };
  const divider = (
    <div className="my-5 flex items-center gap-3 text-xs text-muted">
      <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
    </div>
  );
  return (
    <>
      {place === "below" && divider}
      <a href={`/api/auth/google${query}`} onClick={press} className={`${buttonClass} border border-border bg-surface hover:bg-surface-2`}>
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
          <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.4-1.66 4.1-5.5 4.1-3.31 0-6-2.74-6-6.2s2.69-6.2 6-6.2c1.88 0 3.14.8 3.86 1.49l2.63-2.54C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.66 0 9.4-3.98 9.4-9.58 0-.64-.07-1.13-.16-1.62H12z" />
        </svg>
        {verb} with Google
      </a>
      {place === "above" && divider}
    </>
  );
}
