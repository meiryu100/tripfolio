"use client";

import { Cookie } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { buttonClass } from "@/components/button-class";
import { api, errorMessage } from "@/lib/api-client";
import { CONSENT_EVENT, COOKIE_DETAILS, savedConsent, type Consent } from "@/lib/consent";
import { toast } from "@/lib/ui";

/**
 * The first page the visitor saw, kept in memory only (not in storage) until they accept all cookies:
 * then the server stores it as the sign-up attribution cookie (see src/lib/attribution.ts).
 */
const firstVisit = typeof window === "undefined" ? null : { landing: location.href, referrer: document.referrer };

// "Cookie settings" links reopen the banner after a choice was made.
let reopened = false;
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const setReopened = (v: boolean) => {
  reopened = v;
  listeners.forEach((l) => l());
};

const getShown = () => reopened || !savedConsent();

export const openCookieSettings = () => setReopened(true);

/** Text button for footers and settings that reopens the banner. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openCookieSettings} className={className}>
      Cookie settings
    </button>
  );
}

// On phones the fixed banner covered these pages' submit button, so there it sits below the form instead.
const FORM_PAGES = ["/register", "/login", "/forgot-password", "/reset-password"];

export function CookieBanner() {
  // Hidden on the server and until the cookie has been read, so it never flashes for returning visitors.
  const shown = useSyncExternalStore(subscribe, getShown, () => false);
  const [details, setDetails] = useState(false);
  const [saving, setSaving] = useState(false);
  // Onboarding's steps keep their buttons in a bottom bar; the banner waits until the user is through.
  const pathname = usePathname();
  const onboarding = pathname.startsWith("/onboarding");
  const belowForm = FORM_PAGES.includes(pathname);

  const bannerRef = useRef<HTMLElement>(null);
  const visible = shown && !onboarding;

  // Where the banner is fixed, tell the page how tall it is (see `body` in globals.css) and the content
  // underneath can still be scrolled into view.
  useEffect(() => {
    const el = bannerRef.current;
    if (!visible || !el) return;
    const root = document.body.style;
    const update = () => root.setProperty("--cookie-banner-height", getComputedStyle(el).position === "fixed" ? `${el.offsetHeight}px` : "0px");
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.removeProperty("--cookie-banner-height");
    };
  }, [visible, belowForm]);

  if (!visible) return null;

  const choose = async (choice: Consent) => {
    setSaving(true);
    try {
      await api.post("/api/consent", { choice, ...(choice === "all" && firstVisit) });
      window.dispatchEvent(new Event(CONSENT_EVENT));
      setDetails(false);
      setReopened(false);
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    // z-45: above the page and the phone tab bar (z-40), below every dialog and sheet (z-50 and up),
    // so it never covers their buttons.
    <section
      ref={bannerRef}
      aria-label="Cookie consent"
      className={`animate-fade fixed inset-x-0 bottom-0 z-[45] p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:p-4 md:pb-4 ${belowForm ? "max-md:static" : ""}`}
    >
      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-surface p-2.5 shadow-float sm:p-4">
        <div className="flex items-start gap-3">
          <Cookie className="mt-0.5 hidden size-5 shrink-0 text-brand sm:block" aria-hidden />
          <p className="min-w-0 text-[13px] leading-snug sm:text-sm">
            {/* Phones get the short version, so the banner doesn't cover a quarter of the first screen. */}
            <span className="sm:hidden">Essential cookies keep you signed in; analytics only with your OK. No ads. </span>
            <span className="hidden sm:inline">
              Essential cookies keep you signed in. With your OK we also note which link brought you here and use Google Analytics to
              see how the site is used. No ads.{" "}
            </span>
            <button
              type="button"
              onClick={() => setDetails((d) => !d)}
              aria-expanded={details}
              className="font-semibold text-brand underline-offset-2 hover:underline"
            >
              Cookie details
            </button>
          </p>
        </div>

        {details && (
          <ul className="mt-3 grid gap-2 text-sm">
            {COOKIE_DETAILS.map((c) => (
              <li key={c.name} className="rounded-xl bg-surface-2 px-3 py-2">
                <p className="font-mono text-xs font-semibold">
                  {c.name} <span className="font-sans font-medium text-muted">· {c.necessary ? "essential" : "optional"} · {c.duration}</span>
                </p>
                <p className="text-muted">{c.why}</p>
              </li>
            ))}
          </ul>
        )}
        {details && (
          <p className="mt-3 text-sm text-muted">
            More in our{" "}
            <Link href="/privacy" className="font-semibold text-brand hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        )}

        <div className="mt-2 grid grid-cols-2 gap-2 sm:mt-3">
          <button type="button" disabled={saving} onClick={() => choose("all")} className={buttonClass("secondary", "sm", "w-full sm:h-11 sm:rounded-xl")}>
            Accept all
          </button>
          <button type="button" disabled={saving} onClick={() => choose("essential")} className={buttonClass("secondary", "sm", "w-full sm:h-11 sm:rounded-xl")}>
            Essential only
          </button>
        </div>
      </div>
    </section>
  );
}
