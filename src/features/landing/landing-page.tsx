"use client";

import { ArrowRight, Camera, Compass, Globe2, MapPinned, Users } from "lucide-react";
import Link from "next/link";
import { trackClick } from "@/components/analytics";
import { SkyScene } from "@/components/illustrations";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { CountUp, Parallax, Reveal } from "@/components/motion";
import { illustration, Photo } from "@/components/photo";
import { Avatar, buttonClass } from "@/components/ui";
import { useMeQuery } from "@/features/auth/api";
import { useExplore } from "@/features/explore/api";
import { HomeFaq } from "@/features/landing/home-faq";
import { TryItSection } from "@/features/landing/try-it-section";
import { WorldMap } from "@/features/map/world-map";
import { getCountry } from "@/lib/countries";
import type { CountryStatus } from "@/lib/types";

const PREVIEW: Record<string, CountryStatus> = Object.fromEntries([
  ...["US", "CA", "MX", "BR", "PE", "GB", "FR", "ES", "IT", "DE", "GR", "TR", "EG", "JP", "TH", "VN", "AU", "IS", "PT", "MA"].map((c) => [c, "visited"]),
  ...["AR", "CL", "NZ", "ZA", "KE", "IN", "NO", "ID", "MN", "CO"].map((c) => [c, "wishlist"]),
]);

// Each step gets one of the map's soft tints: visited green, primary blue, want-to-visit orange.
const STORY_TINTS = ["bg-visited-soft text-visited", "bg-brand-soft text-brand", "bg-wishlist-soft text-wishlist"];

const STORY = [
  {
    icon: MapPinned,
    kicker: "01 · Map it",
    title: "Paint the world you've seen",
    body: "Tap a country and it lights up. Visited in green, dreams in orange — and a live count of how much of the planet you've explored.",
  },
  {
    icon: Camera,
    kicker: "02 · Remember it",
    title: "Keep every trip, not just the country",
    body: "Dates, cities, photos and the story you'll want to tell. Go back to Japan three times? That's three trips on one country.",
  },
  {
    icon: Users,
    kicker: "03 · Share it",
    title: "Discover the world through friends",
    body: "Follow travelers, explore their maps, and find your next destination in the places they loved.",
  },
];

export function LandingPage() {
  const me = useMeQuery().data;
  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="sticky top-0 z-30 bg-[color-mix(in_oklab,var(--bg-top)_82%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo className="shrink-0" />
          {me ? (
            <Link href="/home" className={buttonClass("primary", "md")}>
              Open my world
            </Link>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link href="/login" onClick={() => trackClick("login_header")} className={buttonClass("secondary", "md", "h-10 px-3.5 max-[359px]:px-2 max-[359px]:text-[13px] sm:h-11 sm:px-5")}>
                Log In
              </Link>
              <Link href="/register" onClick={() => trackClick("get_started_header")} className={buttonClass("primary", "md", "h-10 px-3.5 max-[359px]:px-2 max-[359px]:text-[13px] sm:h-11 sm:px-5")}>
                <span className="sm:hidden">Sign Up</span>
                <span className="hidden sm:inline">Get Started</span>
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* ── Hero: headline beside a pastel illustration (above it on phones), then the live map card.
          On phones it stays short enough that "Start your map" shows above the cookie banner. ── */}
      <section className="relative mx-auto max-w-6xl px-4 pt-4 pb-20 sm:px-6 sm:pt-10 lg:pt-14">
        <div className="grid items-center gap-3 sm:gap-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
          <div className="animate-rise-soft relative z-10 text-center lg:text-left">
            <p className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full bg-surface px-4 sm:mb-5 py-1.5 text-sm font-bold text-brand shadow-soft lg:mx-0">
              <Globe2 className="size-4" aria-hidden /> The free travel map app
            </p>
            <h1 className="text-[36px] leading-[1.04] font-extrabold tracking-[-0.035em] sm:text-6xl lg:text-[64px]">
              Your world.
              <br />
              <span className="text-gradient">Your journeys.</span>
              <br />
              Your memories.
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-base leading-normal text-muted sm:mt-5 sm:text-lg sm:leading-relaxed lg:mx-0">
              <span className="hidden sm:inline">Tripfolio is a free travel map app: map</span>
              <span className="sm:hidden">Map</span> every country you&apos;ve been to, keep the stories behind them, and explore the world through other travelers.
            </p>
            <div className="mt-4 flex flex-col justify-center gap-3 sm:mt-8 sm:flex-row lg:justify-start">
              <Link
                href={me ? "/home" : "/register"}
                onClick={() => trackClick("start_map_hero", { signed_in: me ? "yes" : "no" })}
                className={buttonClass("primary", "lg", "min-w-48 text-base shadow-glow")}
              >
                Start your map <ArrowRight className="size-5" />
              </Link>
              {!me && (
                <Link href="/login" onClick={() => trackClick("have_account_hero")} className={buttonClass("secondary", "lg", "min-w-48 text-base")}>
                  I have an account
                </Link>
              )}
            </div>
          </div>

          <div className="relative order-first mx-auto w-full max-w-[320px] max-sm:[@media(max-height:600px)]:hidden sm:max-w-md lg:order-none lg:max-w-none">
            <SkyScene className="w-[46%] sm:w-full" />
            <Parallax speed={-0.1} className="absolute top-[4%] right-0 sm:right-2">
              <div className="animate-float rounded-3xl bg-surface px-4 py-3 shadow-float sm:px-5 sm:py-4 dark:border dark:border-border">
                <p className="font-heading text-2xl font-extrabold tracking-tight text-visited sm:text-3xl">
                  <CountUp value={20} />
                </p>
                <p className="text-xs text-muted">
                  countries · <CountUp value={10.3} decimals={1} suffix="%" /> of the world
                </p>
              </div>
            </Parallax>
            <Parallax speed={-0.14} className="absolute bottom-[12%] -left-2 hidden sm:block lg:-left-8">
              <FloatingTrip emoji="🗻" hue={350} title="Autumn in Japan" sub="Nov 8 – Nov 21 · 3 photos" flag="🇯🇵" />
            </Parallax>
          </div>
        </div>

        <div className="relative mt-12 lg:mt-16">
          <Parallax speed={-0.05}>
            <div className="rounded-[32px] bg-surface p-2.5 shadow-float sm:p-3 dark:border dark:border-border">
              <WorldMap statuses={PREVIEW} zoomable={false} className="aspect-[2/1] w-full" />
            </div>
          </Parallax>
          <Parallax speed={-0.22} className="absolute right-0 -bottom-6 hidden md:block lg:-right-10">
            <FloatingTrip emoji="🏔️" hue={140} title="Andes & Machu Picchu" sub="@daniel.wanders" flag="🇵🇪" delay />
          </Parallax>
        </div>
      </section>

      {/* ── Try it: color your own map without signing up, plus the promo video ── */}
      <TryItSection />

      {/* ── Story: three steps, alternating, revealed on scroll ── */}
      <section className="mx-auto grid max-w-6xl gap-6 px-4 pb-20 sm:px-6 md:grid-cols-3">
        {STORY.map(({ icon: Icon, kicker, title, body }, i) => (
          <Reveal key={title} index={i} className="lift rounded-[28px] bg-surface p-7 shadow-card dark:border dark:border-border">
            <span className={`flex size-14 items-center justify-center rounded-full ${STORY_TINTS[i]}`} aria-hidden>
              <Icon className="size-6" />
            </span>
            <p className="mt-5 text-xs font-bold tracking-[0.18em] text-brand uppercase">{kicker}</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight">{title}</h2>
            <p className="mt-2 text-muted">{body}</p>
          </Reveal>
        ))}
      </section>

      <CommunityStrip signedIn={Boolean(me)} />

      <HomeFaq />

      {/* ── Closing call to action ── */}
      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <Reveal className="relative overflow-hidden rounded-[32px] bg-gradient-to-b from-bg-top to-surface px-6 pt-8 pb-14 text-center shadow-card sm:px-12 dark:border dark:border-border">
          <SkyScene className="mx-auto w-56 sm:w-64" />
          <h2 className="mx-auto mt-2 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">Where will your map go next?</h2>
          <p className="mx-auto mt-3 max-w-lg text-lg text-muted">It takes a minute to start. Your first country is one tap away.</p>
          <Link
            href={me ? "/home" : "/register"}
            onClick={() => trackClick("create_account_bottom", { signed_in: me ? "yes" : "no" })}
            className={buttonClass("primary", "lg", "mt-8 text-base shadow-glow")}
          >
            {me ? "Open my world" : "Create your free account"} <ArrowRight className="size-5" />
          </Link>
        </Reveal>
      </section>

      <SiteFooter />
    </div>
  );
}

function FloatingTrip({ emoji, hue, title, sub, flag, delay }: { emoji: string; hue: number; title: string; sub: string; flag: string; delay?: boolean }) {
  return (
    <div
      className="animate-float flex items-center gap-3 rounded-full bg-surface p-2 pr-5 shadow-float dark:border dark:border-border"
      style={delay ? { animationDelay: "-3s" } : undefined}
    >
      <Photo photo={illustration(emoji, hue)} className="size-12 rounded-full" emojiSize="text-xl" />
      <div>
        <p className="flex items-center gap-1.5 text-sm font-bold">
          <span aria-hidden>{flag}</span> {title}
        </p>
        <p className="text-xs text-muted">{sub}</p>
      </div>
    </div>
  );
}

/** Real journeys from the community — social proof with real photos. */
function CommunityStrip({ signedIn }: { signedIn: boolean }) {
  const { data } = useExplore();
  // One trip per traveler, so the strip shows a variety of people and places.
  const seen = new Set<string>();
  const trips = (data?.journeys ?? []).filter((t) => t.cover && !seen.has(t.userId) && seen.add(t.userId)).slice(0, 6);
  if (!trips.length) return null;
  return (
    <section className="pb-24" aria-labelledby="community">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-brand uppercase">From the community</p>
            <h2 id="community" className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Real trips, <span className="text-gradient">real travelers</span>
            </h2>
          </div>
          <Link href={signedIn ? "/explore" : "/register"} className={buttonClass("secondary")}>
            <Compass className="size-4" /> Explore journeys
          </Link>
        </Reveal>
      </div>
      <div className="no-scrollbar mx-auto flex max-w-6xl snap-x gap-4 overflow-x-auto px-4 pb-4 sm:px-6">
        {trips.map((t, i) => {
          const c = getCountry(t.countryCode);
          return (
            <Reveal key={t.id} index={i} className="w-72 shrink-0 snap-start">
              <div className="lift group relative overflow-hidden rounded-[28px] shadow-card">
                <Photo photo={t.cover} alt={`${t.title}, ${c?.name ?? "a trip"}`} className="aspect-[4/5] w-full transition duration-700 group-hover:scale-[1.06]" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" aria-hidden />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <p className="flex items-center gap-1.5 text-sm font-medium text-white/90">
                    <span aria-hidden>{c?.flag}</span> {c?.name}
                  </p>
                  <p className="mt-1 font-heading text-xl leading-tight font-bold">{t.title}</p>
                  {t.author && (
                    <p className="mt-3 flex items-center gap-2 text-sm text-white/90">
                      <Avatar user={t.author} size={24} /> @{t.author.username}
                    </p>
                  )}
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
