import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/button-class";
import { Logo } from "@/components/logo";
import { PublicMap } from "@/features/share/public-map";
import { getCountry } from "@/lib/countries";
import type { CountryStatus } from "@/lib/types";
import { plural } from "@/lib/utils";
import { encodeSharedYear, parseSharedYear } from "@/lib/year-share";

/**
 * A year recap someone shared from `/year`. The numbers live in the URL (`?y=…&c=…`, see
 * src/lib/year-share.ts); nothing is stored. Personal and endless, so not indexed.
 */

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function load(searchParams: Props["searchParams"]) {
  const q = await searchParams;
  return parseSharedYear({ y: first(q.y), c: first(q.c), n: first(q.n), t: first(q.t), d: first(q.d) });
}

const headline = (year: { year: number; countries: string[] }) => `My ${year.year}: ${plural(year.countries.length, "country", "countries")}`;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const year = await load(searchParams);
  const image = `/api/year-card?${encodeSharedYear(year)}`;
  const description = `${plural(year.trips, "trip")} and ${plural(year.countries.length, "country", "countries")} in ${year.year}. Map your own travel year on Tripfolio — it's free.`;
  return {
    title: `${headline(year)} · Tripfolio`,
    description,
    robots: { index: false, follow: true },
    openGraph: { type: "website", title: headline(year), description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: headline(year), description, images: [image] },
  };
}

export default async function SharedYearPage({ searchParams }: Props) {
  const year = await load(searchParams);
  const statuses: Record<string, CountryStatus> = Object.fromEntries(year.countries.map((code) => [code, "visited" as const]));

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="/login" className={buttonClass("ghost", "md")}>
            Sign in
          </Link>
          <Link href="/register" className={buttonClass("primary", "md")}>
            Join free
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <section className="flex flex-col items-center pt-6 text-center">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{headline(year)}</h1>
          <p className="mt-3 font-semibold text-brand">
            {plural(year.trips, "trip")}
            {year.days > 0 && ` · ${plural(year.days, "day")} on the road`}
            {year.newCountries > 0 && ` · ${year.newCountries} new`}
          </p>
          {year.countries.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-center gap-2 text-3xl" aria-label="Countries">
              {year.countries.map((c) => (
                <span key={c} title={getCountry(c)?.name}>
                  {getCountry(c)?.flag}
                </span>
              ))}
            </div>
          )}
        </section>

        <div className="mt-8">
          <PublicMap statuses={statuses} regionStatuses={{}} />
        </div>

        <section className="bg-aurora mt-12 rounded-3xl p-8 text-center text-brand-fg shadow-glow sm:p-12">
          <h2 className="text-2xl font-bold sm:text-3xl">Map your own world</h2>
          <p className="mx-auto mt-2 max-w-lg text-brand-fg/90">Tap the countries you&apos;ve been to and see how much of the world you&apos;ve covered. It takes a minute, and it&apos;s free.</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <Link href="/countries-visited-map" className={buttonClass("secondary", "lg", "min-w-48")}>
              Make your own map — free
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
