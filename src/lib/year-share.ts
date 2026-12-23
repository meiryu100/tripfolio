import { getCountry } from "@/lib/countries";

/**
 * A year recap carried in a URL, like a try-it map (see map-share.ts): `/y?y=2026&c=FR,IT&n=1&t=3&d=14`.
 * The numbers come from the person's own recap and nothing is stored on the server. It holds no name
 * and only the countries they chose to share, so a public card can't leak anything the privacy settings hide.
 */

const MAX_PARAM_LENGTH = 1000;
const MAX_COUNTRIES = 60;

export interface SharedYear {
  year: number;
  countries: string[];
  newCountries: number;
  trips: number;
  days: number;
}

const count = (raw: string | null | undefined, max: number) => {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? Math.min(n, max) : 0;
};

/** Reads the recap from query values; anything unknown is ignored, numbers are capped. */
export function parseSharedYear(q: { y?: string | null; c?: string | null; n?: string | null; t?: string | null; d?: string | null }): SharedYear {
  const year = Number(q.y);
  const countries =
    q.c && q.c.length <= MAX_PARAM_LENGTH
      ? [...new Set(q.c.split(",").filter((code) => /^[A-Z]{2}$/.test(code) && getCountry(code)))].sort().slice(0, MAX_COUNTRIES)
      : [];
  return {
    year: Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : new Date().getFullYear(),
    countries,
    newCountries: Math.min(count(q.n, 999), countries.length),
    trips: count(q.t, 999),
    days: count(q.d, 9999),
  };
}

/** The query string for a recap, always in the same order so one recap has one URL. */
export function encodeSharedYear(s: SharedYear) {
  const q = new URLSearchParams();
  q.set("y", String(s.year));
  if (s.countries.length) q.set("c", [...s.countries].sort().join(","));
  q.set("n", String(s.newCountries));
  q.set("t", String(s.trips));
  q.set("d", String(s.days));
  return q;
}

/** The share link for a recap, tagged so sign-ups from it are counted (see src/lib/attribution.ts). */
export function sharedYearPath(s: SharedYear) {
  const q = encodeSharedYear(s);
  q.set("utm_source", "share");
  q.set("utm_medium", "year");
  return `/y?${q}`;
}
