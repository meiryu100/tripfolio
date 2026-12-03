"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Images, MapPin, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { api, errorMessage } from "@/lib/api-client";
import { getCountry } from "@/lib/countries";
import type { Relationship, Trip, UserSummary } from "@/lib/types";
import { toast } from "@/lib/ui";
import { cn, formatDateRange, plural } from "@/lib/utils";
import { CountUp, Reveal } from "./motion";
import { TripCover } from "./photo";
import { Avatar, Button, Skeleton } from "./ui";

export function TripCard({ trip, showAuthor }: { trip: Trip; showAuthor?: boolean }) {
  const c = getCountry(trip.countryCode);
  const dates = formatDateRange(trip.startDate, trip.endDate);
  return (
    <Link
      href={`/trips/${trip.id}`}
      className="lift group block rounded-3xl bg-surface p-2 shadow-card dark:border dark:border-border"
    >
      <div className="relative overflow-hidden rounded-[20px]">
        <TripCover
          photo={trip.cover}
          flag={c?.flag ?? "🌍"}
          className="aspect-[16/10] w-full transition duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
        />
        {/* Soft gradient so the flag/title area reads like a travel postcard. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/25 to-transparent opacity-0 transition duration-500 group-hover:opacity-100" aria-hidden />
        {showAuthor && trip.author && (
          <span className="absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-black/55 py-0.5 pr-2.5 pl-0.5 text-xs font-medium text-white backdrop-blur">
            <Avatar user={trip.author} size={20} /> @{trip.author.username}
          </span>
        )}
      </div>
      <div className="px-2.5 pt-3 pb-2">
        <p className="flex items-center gap-2 font-bold">
          <span className="text-lg leading-none" aria-hidden>
            {c?.flag}
          </span>
          <span className="truncate">{trip.title || c?.name}</span>
        </p>
        {trip.cities.length > 0 && (
          <p className="mt-1 flex items-center gap-1 truncate text-sm text-muted">
            <MapPin className="size-3.5 shrink-0" aria-hidden /> {trip.cities.join(" · ")}
          </p>
        )}
        <div className="mt-2 flex items-center justify-between gap-2 text-sm text-muted">
          <span className="truncate">{dates ?? c?.name}</span>
          <span className="flex shrink-0 items-center gap-1">
            <Images className="size-4" aria-hidden /> {plural(trip.photoCount, "Photo")}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function TripCardSkeleton() {
  return (
    <div className="rounded-3xl bg-surface p-2 shadow-card">
      <Skeleton className="aspect-[16/10] rounded-[20px]" />
      <div className="grid gap-2 px-2.5 pt-3 pb-2">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  );
}

export function TripGrid({ trips, showAuthor, columns = 3 }: { trips: Trip[]; showAuthor?: boolean; columns?: 2 | 3 | 4 }) {
  return (
    <div
      className={cn(
        "grid gap-4 sm:grid-cols-2",
        columns === 3 && "lg:grid-cols-3",
        columns === 4 && "lg:grid-cols-4",
      )}
    >
      {trips.map((t, i) => (
        <Reveal key={t.id} index={i}>
          <TripCard trip={t} showAuthor={showAuthor} />
        </Reveal>
      ))}
    </div>
  );
}

export function TripGridSkeleton({ count = 3, columns = 3 }: { count?: number; columns?: 2 | 3 | 4 }) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2", columns === 3 && "lg:grid-cols-3", columns === 4 && "lg:grid-cols-4")}>
      {Array.from({ length: count }, (_, i) => (
        <TripCardSkeleton key={i} />
      ))}
    </div>
  );
}

/**
 * Follow / Following / Requested. Keeps its own optimistic state so it works
 * the same in profile headers and long lists.
 */
export function FollowButton({
  user,
  relationship,
  isPrivate,
  size = "sm",
  className,
}: {
  user: Pick<UserSummary, "username" | "firstName">;
  relationship: Relationship;
  isPrivate?: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  const qc = useQueryClient();
  const [rel, setRel] = useState(relationship);
  const [prevProp, setPrevProp] = useState(relationship);
  const [busy, setBusy] = useState(false);
  const [hover, setHover] = useState(false);
  // Follow server truth when the parent refetches.
  if (prevProp !== relationship) {
    setPrevProp(relationship);
    setRel(relationship);
  }

  const active = rel.following || rel.requested;
  const toggle = async () => {
    const prev = rel;
    setBusy(true);
    setRel(active ? { ...rel, following: false, requested: false, friends: false } : { ...rel, following: !isPrivate, requested: Boolean(isPrivate) });
    try {
      const res = active
        ? await api.delete<{ relationship: Relationship }>(`/api/users/${user.username}/follow`)
        : await api.post<{ relationship: Relationship }>(`/api/users/${user.username}/follow`);
      setRel(res.relationship);
      if (!active) toast(res.relationship.requested ? `Follow request sent to ${user.firstName}` : `Following ${user.firstName} ✓`);
      for (const key of [["profile"], ["follows"], ["explore"], ["feed"], ["friends"], ["map", user.username.toLowerCase()], ["trips", user.username.toLowerCase()]])
        qc.invalidateQueries({ queryKey: key });
    } catch (e) {
      setRel(prev);
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const label = rel.following ? (hover ? "Unfollow" : rel.friends ? "Friends" : "Following") : rel.requested ? (hover ? "Cancel" : "Requested") : rel.followsYou ? "Follow back" : "Follow";

  return (
    <Button
      size={size}
      variant={active ? "secondary" : "primary"}
      className={cn("min-w-26", active && hover && "border-danger/40 text-danger", className)}
      onClick={toggle}
      disabled={busy}
      aria-pressed={active}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {label}
    </Button>
  );
}

export function UserRow({
  user,
  relationship,
  meta,
  isMe,
  action,
}: {
  user: UserSummary;
  relationship?: Relationship;
  meta?: ReactNode;
  isMe?: boolean;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      <Link href={`/u/${user.username}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar user={user} size={44} />
        <div className="min-w-0">
          <p className="truncate font-semibold">
            {user.firstName} {user.lastName}
          </p>
          <p className="flex min-w-0 items-center gap-1.5 truncate text-sm text-muted">
            <span className="truncate">
              @{user.username}
              {meta && <> · {meta}</>}
            </span>
            {relationship?.friends ? (
              <span className="shrink-0 rounded-full bg-visited-soft px-2 py-0.5 text-[11px] font-semibold text-visited">Friends</span>
            ) : relationship?.followsYou ? (
              <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium">Follows you</span>
            ) : null}
          </p>
        </div>
      </Link>
      {action ?? (!isMe && relationship && <FollowButton user={user} relationship={relationship} />)}
    </div>
  );
}

export function UserRowSkeleton() {
  return (
    <div className="flex items-center gap-3 py-3">
      <Skeleton className="size-11 rounded-full" />
      <div className="grid flex-1 gap-1.5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3.5 w-24" />
      </div>
      <Skeleton className="h-9 w-24 rounded-full" />
    </div>
  );
}

export function Stat({
  value,
  label,
  href,
  tone,
  icon: Icon,
}: {
  value: ReactNode;
  label: string;
  href?: string;
  tone?: "visited" | "wishlist" | "brand" | "ai";
  icon?: LucideIcon;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p
          className={cn(
            "font-heading text-3xl font-extrabold tracking-tight tabular-nums",
            tone === "visited" && "text-visited",
            tone === "wishlist" && "text-wishlist",
            tone === "brand" && "text-brand",
            tone === "ai" && "text-brand",
          )}
        >
          {typeof value === "number" ? <CountUp value={value} /> : value}
        </p>
        {Icon && (
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-full",
              tone === "visited" ? "bg-visited-soft text-visited" : tone === "wishlist" ? "bg-wishlist-soft text-wishlist" : "bg-brand-soft text-brand",
            )}
            aria-hidden
          >
            <Icon className="size-4.5" />
          </span>
        )}
      </div>
      <p className="mt-0.5 text-xs text-muted sm:text-sm">{label}</p>
    </>
  );
  const cls = "lift block h-full rounded-3xl bg-surface px-5 py-4 shadow-card dark:border dark:border-border";
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function BackLink({ fallback, label, overlay }: { fallback: string; label: string; overlay?: boolean }) {
  const router = useRouter();
  return (
    <button
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
      className={cn(
        "flex min-h-11 max-w-full items-center gap-1.5 transition",
        // overlay: a white pill for sitting on a cover photo.
        overlay
          ? "rounded-full bg-surface py-1 pr-4 pl-2.5 text-sm font-bold text-fg shadow-soft hover:bg-surface-2"
          : "-ml-1 mb-4 rounded-lg px-1 py-1 text-[15px] font-medium text-muted hover:text-fg",
      )}
    >
      <ArrowLeft className="size-5 shrink-0" aria-hidden />
      <span className="min-w-0 truncate">{label}</span>
    </button>
  );
}

/** "Load more" for infinite lists. */
export function LoadMore({ hasMore, loading, onClick }: { hasMore: boolean; loading: boolean; onClick: () => void }) {
  if (!hasMore) return null;
  return (
    <div className="mt-6 flex justify-center">
      <Button variant="secondary" onClick={onClick} loading={loading}>
        Load more
      </Button>
    </div>
  );
}
