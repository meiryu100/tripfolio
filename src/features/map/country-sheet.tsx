"use client";

import { CalendarDays, Check, ChevronRight, Circle, Compass, Heart, Images, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { TripCover } from "@/components/photo";
import { Avatar, Button, navigateFromOverlay, OverlayLink, Sheet, SheetClose, Skeleton } from "@/components/ui";
import { useMe } from "@/features/auth/api";
import { useCountryDetail } from "@/features/explore/api";
import { InviteCard } from "@/features/share/share";
import { flatten, useProfile } from "@/features/social/api";
import { useSaveTrip, useUserTrips } from "@/features/trips/api";
import { errorMessage } from "@/lib/api-client";
import { getCountry } from "@/lib/countries";
import { isRegionCountry, REGION_COUNTRIES, type RegionCountry } from "@/lib/regions";
import type { CountryStatus, Trip, UserSummary } from "@/lib/types";
import { closeCountry, openTripEditor, pulseCountry, setMapView, toast, useUI } from "@/lib/ui";
import { cn, formatDateRange, plural } from "@/lib/utils";
import { useSetCountryStatus, useUserMap } from "./api";

// Country shapes (~100 KB) load on demand, like the world map.
const CountryCloseUp = dynamic(() => import("./country-closeup-impl").then((m) => m.CountryCloseUp), { ssr: false });

export function CountrySheet() {
  const sheet = useUI((s) => s.countrySheet);
  return (
    <Sheet open={Boolean(sheet)} onClose={closeCountry} label="Country details" tone="page" handle={false}>
      {sheet && <CountrySheetBody key={sheet.code + sheet.username} code={sheet.code} username={sheet.username} />}
    </Sheet>
  );
}

/** Change the viewer's status for a country, with toast + map highlight. */
export function useApplyStatus() {
  const me = useMe();
  const mutation = useSetCountryStatus(me.username);
  return {
    pending: mutation.isPending,
    apply(code: string, next: CountryStatus | null) {
      const name = getCountry(code)?.name ?? code;
      pulseCountry(code);
      mutation.mutate(
        { code, status: next },
        {
          onSuccess: () => {
            if (next === "visited") toast(`${name} added to your world ✓`);
            else if (next === "wishlist") toast(`${name} added to your wishlist ♡`);
            else toast(`${name} removed from your map`, "info");
          },
          onError: (e) => toast(errorMessage(e), "error"),
        },
      );
    },
  };
}

function CountrySheetBody({ code, username }: { code: string; username: string }) {
  const country = getCountry(code);
  const me = useMe();
  const isMine = me.username.toLowerCase() === username.toLowerCase();

  if (!country) return null;
  return (
    <div className="min-h-0 overflow-y-auto">
      {/* Close-up of the country on its map, with the sheet's rounded top sliding over it. */}
      <div className="relative h-36 bg-gradient-to-b from-bg-top to-surface-2 sm:h-40">
        <CloseUp code={code} username={username} />
        <SheetClose onClick={closeCountry} raised className="absolute top-3 right-3" />
      </div>
      <div className="relative -mt-7 rounded-t-[28px] bg-bg px-5 pt-3 pb-6 shadow-[0_-12px_30px_-18px_rgb(20_40_80/0.3)] sm:px-6">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-border" aria-hidden />
        <div className="mb-4 flex items-center gap-3">
          <span className="text-4xl leading-none" aria-hidden>
            {country.flag}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[28px] leading-tight font-extrabold tracking-tight">{country.name}</h2>
            <p className="text-sm text-muted">
              {country.capital && `${country.capital} · `}
              {country.continent}
            </p>
          </div>
        </div>

        {isMine ? <MyCountry code={code} name={country.name} /> : <TheirCountry code={code} username={username} />}
        {isRegionCountry(code) && <OpenRegionsMap country={code} />}
        <PeopleYouFollow code={code} exclude={isMine ? undefined : username} />
        <OverlayLink
          href={`/explore/${code.toLowerCase()}`}
          onClick={closeCountry}
          className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand hover:underline"
        >
          <Compass className="size-4" aria-hidden /> Discover {country.name}
        </OverlayLink>
      </div>
    </div>
  );
}

/** The close-up shows the viewer's own colors on their map, or the other traveler's on theirs. */
function CloseUp({ code, username }: { code: string; username: string }) {
  const map = useUserMap(username);
  return <CountryCloseUp code={code} statuses={map.data?.statuses ?? {}} className="absolute inset-0 size-full" />;
}

const OPTIONS: { value: CountryStatus | null; label: string; icon: typeof Check }[] = [
  { value: "visited", label: "Visited", icon: Check },
  { value: "wishlist", label: "Want to visit", icon: Heart },
  { value: null, label: "Not visited", icon: Circle },
];

function MyCountry({ code, name }: { code: string; name: string }) {
  const me = useMe();
  const map = useUserMap(me.username);
  const tripsQuery = useUserTrips(me.username, { country: code });
  const trips = flatten(tripsQuery.data);
  const status = map.data?.statuses[code] ?? null;
  const { apply } = useApplyStatus();
  // After a one-tap year saves a trip, offer the invite card (the chips disappear once a trip exists).
  const [yearSaved, setYearSaved] = useState(false);
  const locked = trips.length > 0;

  if (map.isPending) return <Skeleton className="h-28" />;

  if (!status && !locked) {
    return (
      <div className="animate-rise">
        <p className="mb-4 text-muted">Add to your journey</p>
        <div className="grid gap-2.5">
          <Button size="lg" variant="visited" onClick={() => apply(code, "visited")}>
            <Check className="size-5" /> Mark as Visited
          </Button>
          <Button size="lg" variant="secondary" onClick={() => apply(code, "wishlist")}>
            <Heart className="size-5 text-wishlist" /> Want to Visit
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div role="radiogroup" aria-label="Status" className="grid grid-cols-3 gap-1 rounded-full bg-surface p-1 shadow-card dark:border dark:border-border">
        {OPTIONS.map(({ value, label, icon: Icon }) => {
          const active = status === value;
          const disabled = locked && value !== "visited";
          return (
            <button
              key={label}
              role="radio"
              aria-checked={active}
              disabled={disabled}
              title={disabled ? "Countries with trips stay visited" : undefined}
              onClick={() => !active && apply(code, value)}
              className={cn(
                "flex min-h-11 items-center justify-center gap-1.5 rounded-full px-1.5 text-sm font-semibold transition duration-200 disabled:opacity-40 sm:px-2",
                // Map colors with dark text, so the control matches the country's fill on the map.
                active && value === "visited" && "bg-visited-fill font-extrabold text-[#0b3b28]",
                active && value === "wishlist" && "bg-wishlist-fill font-extrabold text-[#4a1f04]",
                active && value === null && "bg-surface-2 font-bold text-fg",
                !active && "text-muted hover:text-fg",
              )}
            >
              <Icon className="hidden size-4 shrink-0 sm:block" aria-hidden />
              <span className="text-center leading-tight">{label}</span>
            </button>
          );
        })}
      </div>
      {locked && <p className="mt-2 text-xs text-muted">Countries with trips stay visited.</p>}

      <h3 className="mt-6 mb-2.5 text-[17px] font-extrabold tracking-tight">Your trips</h3>
      {tripsQuery.isPending ? (
        <Skeleton className="h-20" />
      ) : trips.length === 0 ? (
        <p className="rounded-[22px] border border-dashed border-border bg-surface/60 px-4 py-5 text-center text-sm text-muted">
          {status === "visited" ? `Add dates, photos and a memory from ${name}.` : "Planning to go? Add a trip once you've been."}
        </p>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5">
          {trips.map((t, i) => (
            <TripRow key={t.id} trip={t} index={trips.length > 1 ? trips.length - i : undefined} />
          ))}
        </div>
      )}

      {status === "visited" && !tripsQuery.isPending && trips.length === 0 && (
        <YearChips code={code} name={name} onSaved={() => setYearSaved(true)} />
      )}

      {yearSaved && trips.length > 0 && <InviteCard username={me.username} className="mt-4" />}

      <Button
        size="lg"
        variant={trips.length ? "secondary" : "primary"}
        className="mt-4 w-full"
        onClick={() => openTripEditor({ country: code })}
      >
        <Plus className="size-5" /> {trips.length ? "Add Another Trip" : "Add Trip"}
      </Button>
    </div>
  );
}

/** One-tap "When did you go?": saves a trip titled "Country YEAR" without opening the full editor. */
function YearChips({ code, name, onSaved }: { code: string; name: string; onSaved: () => void }) {
  const me = useMe();
  const save = useSaveTrip(me.username);
  const thisYear = new Date().getFullYear();
  const years = [thisYear, thisYear - 1, thisYear - 2, thisYear - 3];

  // `disabled` only applies after a re-render, so a fast double-click would send two requests.
  const busy = useRef(false);

  const add = (year: number | null) => {
    if (busy.current) return;
    busy.current = true;
    save.mutate(
      {
        input: {
          countryCode: code,
          title: year ? `${name} ${year}` : name,
          description: "",
          cities: [],
          startDate: year ? `${year}-01-01` : null,
          endDate: null,
          photoIds: [],
        },
      },
      {
        onSuccess: () => {
          toast(`Trip added to ${name} ✓`);
          onSaved();
        },
        onError: (e) => toast(errorMessage(e), "error"),
        onSettled: () => {
          busy.current = false;
        },
      },
    );
  };

  return (
    <div className="mt-4">
      <p className="mb-2 text-sm font-semibold">When did you go?</p>
      <div className="flex flex-wrap gap-2">
        {years.map((y) => (
          <Button key={y} size="sm" variant="secondary" disabled={save.isPending} onClick={() => add(y)}>
            {y}
          </Button>
        ))}
        <Button size="sm" variant="secondary" disabled={save.isPending} onClick={() => add(null)}>
          Don&apos;t remember
        </Button>
      </div>
    </div>
  );
}

function TheirCountry({ code, username }: { code: string; username: string }) {
  const me = useMe();
  const profile = useProfile(username);
  const theirMap = useUserMap(username);
  const myMap = useUserMap(me.username);
  const tripsQuery = useUserTrips(username, { country: code });
  const trips = flatten(tripsQuery.data);
  const { apply } = useApplyStatus();
  const name = profile.data?.firstName ?? "They";
  const status = theirMap.data?.statuses[code];
  const myStatus = myMap.data?.statuses[code];

  if (theirMap.isPending) return <Skeleton className="h-24" />;

  return (
    <div>
      <div
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold",
          status === "visited" && "bg-visited-soft text-visited",
          status === "wishlist" && "bg-wishlist-soft text-wishlist",
          !status && "bg-surface-2 text-muted",
        )}
      >
        {status === "visited" && (
          <>
            <Check className="size-4" aria-hidden /> {name} has been here
          </>
        )}
        {status === "wishlist" && (
          <>
            <Heart className="size-4" aria-hidden /> On {name}&apos;s wishlist
          </>
        )}
        {!status && <>Not on {name}&apos;s map yet</>}
      </div>

      {trips.length > 0 && (
        <>
          <h3 className="mt-5 mb-2.5 text-[17px] font-extrabold tracking-tight">{name}&apos;s trips</h3>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5">
            {trips.map((t) => (
              <TripRow key={t.id} trip={t} />
            ))}
          </div>
        </>
      )}

      <div className="mt-5 flex min-h-14 items-center justify-between gap-3 rounded-[22px] bg-surface px-4 py-2 shadow-card dark:border dark:border-border">
        <span className="text-sm">
          {myStatus === "visited" ? "You've been here too ✓" : myStatus === "wishlist" ? "On your wishlist ♡" : "Your map"}
        </span>
        {!myStatus && (
          <Button size="sm" variant="secondary" onClick={() => apply(code, "wishlist")}>
            <Heart className="size-4 text-wishlist" /> Want to Visit
          </Button>
        )}
      </div>
    </div>
  );
}

/** Countries with regions (USA, Canada, Australia) have their own map: jump to it from the country sheet. */
function OpenRegionsMap({ country }: { country: RegionCountry }) {
  const router = useRouter();
  const info = REGION_COUNTRIES[country];
  const open = () => {
    setMapView(country);
    const tabs = document.querySelector('[role="tablist"][aria-label="Map"]');
    if (tabs) tabs.scrollIntoView({ behavior: "smooth", block: "center" });
    else navigateFromOverlay(() => router.push("/map"));
    closeCountry();
  };
  return (
    <button
      onClick={open}
      className="lift mt-5 flex w-full items-center gap-3 rounded-[22px] bg-surface p-3 text-left shadow-card dark:border dark:border-border"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xl" aria-hidden>
        {info.flag}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">Open the {info.mapName} map</span>
        <span className="block text-sm text-muted">Mark the {info.plural} you&apos;ve visited</span>
      </span>
      <ChevronRight className="size-5 text-muted" aria-hidden />
    </button>
  );
}

/** Social discovery: who you follow has been here / wants to go. */
function PeopleYouFollow({ code, exclude }: { code: string; exclude?: string }) {
  const { data } = useCountryDetail(code);
  if (!data) return null;
  const drop = (list: UserSummary[]) => list.filter((u) => u.username.toLowerCase() !== exclude?.toLowerCase());
  const visited = drop(data.following.visited);
  const wishlist = drop(data.following.wishlist);
  if (!visited.length && !wishlist.length) return null;
  return (
    <section className="mt-6">
      <h3 className="mb-2.5 text-[17px] font-extrabold tracking-tight">People you follow</h3>
      <ul className="grid gap-1 rounded-[22px] bg-surface p-2 shadow-card dark:border dark:border-border">
        {visited.slice(0, 4).map((u) => (
          <PersonLine key={`v${u.id}`} user={u} text="visited" tone="visited" />
        ))}
        {wishlist.slice(0, 4).map((u) => (
          <PersonLine key={`w${u.id}`} user={u} text="wants to visit" tone="wishlist" />
        ))}
      </ul>
    </section>
  );
}

function PersonLine({ user, text, tone }: { user: UserSummary; text: string; tone: "visited" | "wishlist" }) {
  return (
    <li>
      <OverlayLink
        href={`/u/${user.username}`}
        onClick={closeCountry}
        className="flex min-h-11 items-center gap-2.5 rounded-xl px-2 text-sm transition duration-200 hover:bg-surface-2"
      >
        <Avatar user={user} size={28} />
        <span className="min-w-0 flex-1 truncate">
          <span className="font-semibold">{user.firstName}</span> {text}
        </span>
        <span className={cn("size-2 rounded-full", tone === "visited" ? "bg-visited" : "bg-wishlist")} aria-hidden />
      </OverlayLink>
    </li>
  );
}

function TripRow({ trip, index }: { trip: Trip; index?: number }) {
  const flag = getCountry(trip.countryCode)?.flag ?? "🌍";
  const dates = formatDateRange(trip.startDate, trip.endDate, true);
  return (
    <OverlayLink
      href={`/trips/${trip.id}`}
      onClick={closeCountry}
      className="group flex gap-3 rounded-[20px] bg-surface p-2 pr-3 shadow-card transition duration-200 hover:bg-surface-2 dark:border dark:border-border"
    >
      <TripCover photo={trip.cover} flag={flag} className="size-16 shrink-0 rounded-[14px] text-2xl" />
      <div className="min-w-0 flex-1 py-0.5">
        <p className="truncate font-bold">
          {index !== undefined && <span className="mr-1.5 text-xs font-medium text-muted">#{index}</span>}
          {trip.title || getCountry(trip.countryCode)?.name}
        </p>
        {dates && (
          <p className="flex items-center gap-1 text-sm text-muted">
            <CalendarDays className="size-3.5 shrink-0" aria-hidden /> {dates}
          </p>
        )}
        <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-muted">
          <Images className="size-3.5 shrink-0" aria-hidden />
          <span className="shrink-0 whitespace-nowrap">{plural(trip.photoCount, "photo")}</span>
          {trip.description && <span className="min-w-0 truncate italic">· “{trip.description}”</span>}
        </p>
      </div>
      <ChevronRight className="size-5 self-center text-muted transition group-hover:translate-x-0.5" aria-hidden />
    </OverlayLink>
  );
}
