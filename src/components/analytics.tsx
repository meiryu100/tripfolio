"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useSyncExternalStore } from "react";
import { CAMPAIGN_PARAM, knownCampaign } from "@/lib/campaign";
import { CONSENT_EVENT, savedConsent } from "@/lib/consent";

/** The URL without its query, except UTM tags, so sign-in and reset links never leave the site with their tokens. */
function cleanUrl(href: string) {
  const url = new URL(href);
  for (const key of [...url.searchParams.keys()]) if (!key.startsWith("utm_")) url.searchParams.delete(key);
  url.hash = "";
  return url.toString();
}

/** The utm tags this visit arrived with. After Google sign-in or the confirm-email link, only the ad's campaign is left. */
function arrivalTags() {
  const params = new URLSearchParams(window.location.search);
  const tags = [...params].filter(([key]) => key.startsWith("utm_"));
  const ad = knownCampaign(params.get(CAMPAIGN_PARAM));
  return tags.length || !ad ? tags : [["utm_campaign", ad]];
}
// Read when the page loads, before any click can change the address. Only kept in this page's memory.
const visitTags = typeof window === "undefined" ? [] : arrivalTags();

/**
 * Vercel Web Analytics: cookieless page views (no personal data, nothing stored in the browser).
 * Links inside the site have no utm tags, so every later page of the visit gets the ones it arrived
 * with; otherwise filtering by a campaign would only show its landing page.
 */
function beforeSend(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(cleanUrl(event.url));
  if (!url.search) for (const [key, value] of visitTags) url.searchParams.set(key, value);
  return { ...event, url: url.toString() };
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

// Measurement IDs are public (they're in every page's HTML anyway). NEXT_PUBLIC_GA_MEASUREMENT_ID
// overrides it, e.g. to test locally with another property.
const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-H4YSTR6P3C";
// Only the live site counts: local runs and Vercel previews would muddy the numbers.
const GA_HOSTS = ["www.trip-folio.com", "trip-folio.com"];
// Pages opened from an email link carry a secret token in the URL: never load Google there.
const TOKEN_PAGES = ["/reset-password", "/verify-email", "/unsubscribe"];
// GA's own default is 2 years; 13 months is the usual limit for analytics cookies in the EU.
const COOKIE_EXPIRES = 60 * 60 * 24 * 395;

const noSubscribe = () => () => {};
const subscribeConsent = (cb: () => void) => {
  window.addEventListener(CONSENT_EVENT, cb);
  return () => window.removeEventListener(CONSENT_EVENT, cb);
};

/** Removes the _ga cookies, on this host and on the parent domain GA puts them on. */
function deleteGaCookies() {
  const domain = location.hostname.replace(/^www\./, "");
  for (const c of document.cookie.split("; ")) {
    const name = c.split("=")[0];
    if (!name.startsWith("_ga")) continue;
    for (const d of ["", `; domain=${domain}`, `; domain=.${domain}`]) document.cookie = `${name}=; max-age=0; path=/${d}`;
  }
}

/**
 * Google Analytics 4, only after the visitor chose "Accept all" in the cookie banner (src/lib/consent.ts).
 * Until then not even the script is requested. Page views are sent by hand on each route change
 * with a cleaned URL. Choosing "Essential only" later stops it and deletes its cookies.
 */
function GoogleAnalytics({ id }: { id: string }) {
  const consent = useSyncExternalStore(subscribeConsent, savedConsent, () => undefined);
  const pathname = usePathname();
  const liveSite = useSyncExternalStore(noSubscribe, () => GA_HOSTS.includes(location.hostname) || Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID), () => false);
  const allowed = consent === "all" && liveSite;
  const tokenPage = TOKEN_PAGES.includes(pathname);

  useEffect(() => {
    if (!allowed) {
      if (window.gtag) {
        window.gtag("consent", "update", { analytics_storage: "denied" });
        deleteGaCookies();
      }
      return;
    }
    if (!window.gtag) {
      window.dataLayer = window.dataLayer || [];
      // gtag.js only accepts the `arguments` object itself, not an array copy.
      window.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", id, { send_page_view: false, cookie_expires: COOKIE_EXPIRES });
    } else {
      window.gtag("consent", "update", { analytics_storage: "granted" });
    }
  }, [allowed, id]);

  useEffect(() => {
    if (!allowed || tokenPage || !window.gtag) return;
    const page_location = cleanUrl(location.href);
    // Also applies to GA's own automatic events (scrolls, outbound clicks) from here on.
    window.gtag("set", { page_location });
    window.gtag("event", "page_view", { page_location });
  }, [allowed, tokenPage, pathname]);

  if (!allowed || tokenPage) return null;
  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`} strategy="afterInteractive" />;
}

// Short names for the pages with tracked buttons; the event name starts with it ("home_click_login_header").
const PAGE_NAMES: Record<string, string> = {
  "/": "home",
  "/register": "register",
  "/login": "login",
  "/countries-visited-map": "countries_map",
  "/us-states-visited-map": "us_states_map",
};

/**
 * Sends a Google Analytics event for a button click, named after the page it's on, e.g.
 * trackClick("save_map") on the home page sends "home_click_save_map". A no-op unless GA is running,
 * which means the visitor accepted all cookies on the live site. Shows up under Reports → Engagement → Events.
 */
export function trackClick(button: string, params?: Record<string, string | number>) {
  const page = PAGE_NAMES[location.pathname] ?? "other";
  window.gtag?.("event", `${page}_click_${button}`, { ...params, page_path: location.pathname });
}

export function SiteAnalytics() {
  return (
    <>
      <Analytics beforeSend={beforeSend} />
      <GoogleAnalytics id={GA_ID} />
    </>
  );
}
