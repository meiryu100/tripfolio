"use client";

import { ArrowRight, Camera, Globe2, Heart, Luggage, MapPinned, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { Page } from "@/components/app-shell";
import { Stat, TripGrid, TripGridSkeleton } from "@/components/cards";
import { CountUp, Reveal } from "@/components/motion";
import { CountrySearch } from "@/components/country-search";
import { Button, EmptyState, ErrorState, Skeleton, buttonClass } from "@/components/ui";
import { useMe } from "@/features/auth/api";
import { useUserMap } from "@/features/map/api";
import { MapPanel } from "@/features/map/map-panel";
import { useUserRegions } from "@/features/map/regions-api";
import { ActivityItem } from "@/features/social/activity-item";
import { flatten, useFeed, useProfile } from "@/features/social/api";
import { FollowSuggestions } from "@/features/social/follow-suggestions";
import { computeStats, type TravelStats } from "@/features/stats/compute";
import { ByContinent, ContinentChecklist, Milestones, WorldProgress } from "@/features/stats/stats-panel";
import { YearRecapCard } from "@/features/stats/year-recap-card";
import { useUserTrips } from "@/features/trips/api";
import { getCountry } from "@/lib/countries";
import { countVisitedRegions } from "@/lib/regions";
import type { CountryStatus } from "@/lib/types";
import { openCountry, openTripEditor } from "@/lib/ui";
import { greeting } from "@/lib/utils";

export default function HomePage() {
  const me = useMe();
  const map = useUserMap(me.username);
  const profile = useProfile(me.username);
  const trips = useUserTrips(me.username, { limit: 4 });
  const stats = computeStats(map.data?.statuses ?? {});
  const recent = flatten(trips.data).slice(0, 4);
  const isEmpty = map.isSuccess && Object.keys(map.data.statuses).length === 0;

  return (
    <Page wide>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-full min-w-0">
          <p className="text-muted [overflow-wrap:anywhere]">
            {/* Client-only page, so local time is safe here. */}
            {greeting()}, {me.firstName}
          </p>
          <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-tight sm:text-5xl">
            Welcome back to <span className="text-gradient">your world</span>
          </h1>
        </div>
        <CountrySearch
          className="w-full sm:w-72"
          statuses={map.data?.statuses}
          onPick={(c) => openCountry(c.code, me.username)}
          placeholder="Find a country…"
        />
      </header>

      <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Your stats">
        {map.isPending ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[92px] rounded-3xl" />)
        ) : (
          <>
            <Reveal index={0}>
              <Stat value={stats.visited} label="Countries Visited" tone="visited" icon={Globe2} />
            </Reveal>
            <Reveal index={1}>
              <Stat value={stats.wishlist} label="Countries to Visit" tone="wishlist" icon={Heart} href="/wishlist" />
            </Reveal>
            <Reveal index={2}>
              <Stat value={profile.data?.counts.trips ?? "–"} label="Trips" icon={Luggage} href="/trips" />
            </Reveal>
            <Reveal index={3}>
              <Stat value={<CountUp value={stats.explored} decimals={1} suffix="%" />} label="of the World" tone="brand" icon={MapPinned} />
            </Reveal>
          </>
        )}
      </section>

      {map.data && <InsightCard statuses={map.data.statuses} explored={stats.explored} username={me.username} />}

      {map.data && !isEmpty && profile.data && (
        <FirstSteps statuses={map.data.statuses} trips={profile.data.counts.trips} following={profile.data.counts.following} />
      )}

      {/* Map card: the map sits in a white card, on a soft tile, like a postcard. */}
      <Reveal as="section" className="relative rounded-[28px] bg-surface p-2.5 shadow-card sm:p-3 dark:border dark:border-border" aria-label="Your world map">
        <MapPanel
          username={me.username}
          className="aspect-[4/3] w-full sm:aspect-[16/9] lg:aspect-[2/1]"
        />
        {isEmpty && (
          // Below the map's World / USA / Canada / Australia tabs (top-left), which got too wide to share the top row.
          <div className="pointer-events-none absolute inset-x-0 top-[5rem] hidden justify-center px-4 sm:flex">
            <p className="rounded-full bg-surface px-4 py-2 text-sm font-semibold shadow-card">Tap any country to start building your world</p>
          </div>
        )}
      </Reveal>

      {isEmpty && (
        <EmptyState
          className="mt-6"
          icon={<Globe2 />}
          title="Your journey starts here."
          body="Mark your first country and start building your world."
          action={
            <Link href="/explore" className={buttonClass("primary")}>
              Explore the World <ArrowRight className="size-4" />
            </Link>
          }
        />
      )}

      <YearRecapCard className="mt-6" />

      <section className="mt-10" aria-labelledby="recent-trips">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent-trips" className="text-xl font-extrabold tracking-tight">
            Recent Trips
          </h2>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => openTripEditor()}>
              <Plus className="size-4" /> Add
            </Button>
            {recent.length > 0 && (
              <Link href="/trips" className={buttonClass("ghost", "sm")}>
                See all <ArrowRight className="size-4" />
              </Link>
            )}
          </div>
        </div>
        {trips.isPending ? (
          <TripGridSkeleton count={4} columns={4} />
        ) : trips.isError ? (
          <ErrorState body="We couldn't load your trips." onRetry={() => trips.refetch()} />
        ) : recent.length === 0 ? (
          <EmptyState
            icon={<Camera />}
            title="No trips yet"
            body="Pick a country and add your first memory — dates, photos and notes are all optional."
            action={
              <Button onClick={() => openTripEditor()}>
                <Plus className="size-4" /> Add a trip
              </Button>
            }
          />
        ) : (
          <TripGrid trips={recent} columns={4} />
        )}
      </section>

      {map.data && !isEmpty && <TravelStatsSection stats={stats} photos={profile.data?.counts.photos ?? null} username={me.username} />}

      <FriendsActivity />
    </Page>
  );
}

function TravelStatsSection({ stats, photos, username }: { stats: TravelStats; photos: number | null; username: string }) {
  const regions = useUserRegions(username);
  const usStates = countVisitedRegions(regions.data?.statuses ?? {}, "US");
  return (
    <Reveal as="section" className="mt-10" aria-labelledby="travel-stats">
      <h2 id="travel-stats" className="mb-3 text-xl font-extrabold tracking-tight">
        My Travel Stats
      </h2>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="grid gap-4 lg:col-span-2">
          <WorldProgress stats={stats} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Stat value={stats.visited} label="Countries" tone="visited" />
            <Stat value={`${stats.continentsVisited} / 7`} label="Continents" />
            <Stat value={`${usStates} / 50`} label="US states" />
            <Stat value={photos ?? "–"} label="Photos" />
            <Stat value={stats.wishlist} label="On Wishlist" tone="wishlist" />
          </div>
          <Milestones stats={stats} />
        </div>
        <div className="grid content-start gap-4">
          <ContinentChecklist stats={stats} />
          <ByContinent stats={stats} />
        </div>
      </div>
    </Reveal>
  );
}

function FriendsActivity() {
  const feed = useFeed();
  const items = flatten(feed.data).slice(0, 4);
  if (feed.isPending || items.length === 0) return null;
  return (
    <Reveal as="section" className="mt-10" aria-labelledby="friends-activity">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="friends-activity" className="text-xl font-extrabold tracking-tight">
          From people you follow
        </h2>
        <Link href="/friends" className={buttonClass("ghost", "sm")}>
          Open feed <ArrowRight className="size-4" />
        </Link>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((a) => (
          <ActivityItem key={a.id} activity={a} compact />
        ))}
      </div>
    </Reveal>
  );
}

/**
 * Next steps for a new traveler who has marked countries: add the first trip (prefilled with a
 * country they visited) and follow a few travelers. Each half hides once it's done.
 */
function FirstSteps({ statuses, trips, following }: { statuses: Record<string, CountryStatus>; trips: number | null; following: number }) {
  const needsTrip = trips === 0;
  const needsFollows = following < 3;
  const country = useMemo(() => {
    const codes = Object.keys(statuses);
    const code = codes.find((c) => statuses[c] === "visited") ?? codes[0];
    return code ? getCountry(code) : undefined;
  }, [statuses]);
  if (!needsTrip && !needsFollows) return null;

  return (
    <Reveal as="section" className="mb-5 grid gap-4 lg:grid-cols-2" aria-label="Your next steps">
      {needsTrip && (
        <div className="flex flex-col justify-between gap-4 rounded-[28px] bg-surface p-5 shadow-card dark:border dark:border-border">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium text-brand">
              <Camera className="size-4" /> Your first trip
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight">
              {country ? (
                <>
                  Add your trip to {country.flag} {country.name}
                </>
              ) : (
                "Add your first trip"
              )}
            </h2>
            <p className="mt-1 text-sm text-muted">Dates, cities, a few photos — add as much or as little as you like.</p>
          </div>
          <div>
            <Button onClick={() => openTripEditor({ country: country?.code })}>
              <Plus className="size-4" /> Add a trip
            </Button>
          </div>
        </div>
      )}
      {needsFollows && <FollowSuggestions />}
    </Reveal>
  );
}

/** AI-native context card: a short read of your map with one next step. */
function InsightCard({ statuses, explored, username }: { statuses: Record<string, CountryStatus>; explored: number; username: string }) {
  const insight = useMemo(() => {
    const regions = new Map<string, number>();
    const wishlist: string[] = [];
    for (const [code, status] of Object.entries(statuses)) {
      const c = getCountry(code);
      if (!c) continue;
      if (status === "visited") regions.set(c.continent, (regions.get(c.continent) ?? 0) + 1);
      else wishlist.push(code);
    }
    const top = [...regions.entries()].sort((a, b) => b[1] - a[1])[0];
    return { top, next: wishlist[0] ? getCountry(wishlist[0]) : undefined, total: Object.keys(statuses).length };
  }, [statuses]);

  if (insight.total === 0) return null;
  const { top, next } = insight;
  return (
    <section aria-label="Insight" className="context-card animate-rise mb-5 flex items-center gap-x-3 gap-y-3 rounded-3xl px-4 py-3.5 sm:flex-wrap sm:gap-x-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-brand shadow-soft" aria-hidden>
        <Sparkles className="size-4.5" />
      </span>
      <p className="min-w-0 flex-1 text-sm leading-relaxed">
        {top ? (
          <>
            You&apos;ve explored <strong>{explored.toFixed(1)}%</strong> of the world, mostly in <strong>{top[0]}</strong>.
          </>
        ) : (
          <>Your wishlist is taking shape.</>
        )}
        {next && (
          <>
            {" "}
            Next on your wishlist:{" "}
            <strong>
              {next.flag} {next.name}
            </strong>
            .
          </>
        )}
      </p>
      {next && (
        <button
          onClick={() => openCountry(next.code, username)}
          className="min-h-11 w-min shrink-0 rounded-full px-2 text-center text-xs leading-tight font-bold text-brand transition duration-200 hover:bg-surface sm:w-auto sm:px-4 sm:text-sm"
        >
          Open {next.name}
        </button>
      )}
    </section>
  );
}
