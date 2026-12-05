import { COUNTRIES, countrySlug } from "@/lib/countries";
import { countryLocatorImage } from "@/server/share/country-locator";

/** The country page's locator map in the dark theme, generated at build time like the light one. */

export function generateStaticParams() {
  return COUNTRIES.map((c) => ({ slug: countrySlug(c) }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  return countryLocatorImage((await params).slug, "dark");
}
