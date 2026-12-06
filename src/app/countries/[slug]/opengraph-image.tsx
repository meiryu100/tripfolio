import { COUNTRIES, countrySlug } from "@/lib/countries";
import { countryLocatorImage } from "@/server/share/country-locator";

/**
 * Link preview for a country page, also shown on the page as its locator map (light theme; the
 * dark one is ./map-dark). See src/server/share/country-locator.tsx.
 */

export const alt = "Where the country is on the world map";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return COUNTRIES.map((c) => ({ slug: countrySlug(c) }));
}

export default async function OpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  return countryLocatorImage((await params).slug, "light");
}
