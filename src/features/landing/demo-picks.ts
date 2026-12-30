import { getRegion } from "@/lib/regions";
import type { CountryStatus } from "@/lib/types";

/**
 * Countries and regions (US states, Canadian provinces, ...) a visitor colored on the landing page's demo map, kept in this browser (localStorage)
 * so onboarding can offer to start from them. Not sessionStorage: the email confirmation link often opens in a new tab.
 * Picks older than a week are ignored. Browser storage can be unavailable; then it's a no-op.
 */
const KEY = "tf_demo_map";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function saveDemoPicks(statuses: Record<string, CountryStatus>) {
  try {
    if (Object.keys(statuses).length) localStorage.setItem(KEY, JSON.stringify({ savedAt: Date.now(), picks: statuses }));
  } catch {
    // Private mode or storage blocked.
  }
}

/** Stable string snapshot for useSyncExternalStore; parse with parseDemoPicks. */
export function readDemoPicksRaw(): string | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const { savedAt } = JSON.parse(raw) as { savedAt: number };
    return Date.now() - savedAt < MAX_AGE_MS ? raw : null;
  } catch {
    return null;
  }
}

export interface DemoPicks {
  visited: string[];
  wishlist: string[];
  /** Regions, e.g. `US-CA` or `AU-NSW`. Their countries are already in visited / wishlist. */
  states: { code: string; status: CountryStatus }[];
}

export function parseDemoPicks(raw: string | null): DemoPicks {
  const empty: DemoPicks = { visited: [], wishlist: [], states: [] };
  if (!raw) return empty;
  try {
    const v = (JSON.parse(raw) as { picks: Record<string, unknown> }).picks;
    const pick = (s: CountryStatus) => Object.keys(v).filter((k) => /^[A-Z]{2}$/.test(k) && v[k] === s);
    const states = Object.keys(v)
      .filter((k) => getRegion(k) && (v[k] === "visited" || v[k] === "wishlist"))
      .map((code) => ({ code, status: v[code] as CountryStatus }));
    return { visited: pick("visited"), wishlist: pick("wishlist"), states };
  } catch {
    return empty;
  }
}

export function clearDemoPicks() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
