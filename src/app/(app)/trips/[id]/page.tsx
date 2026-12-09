"use client";

import { CalendarDays, ChevronLeft, ChevronRight, Images, MapPin, Pencil, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Page } from "@/components/app-shell";
import { BackLink } from "@/components/cards";
import { Photo, TripCover } from "@/components/photo";
import { Avatar, Button, ErrorState, NotFound, Skeleton, useBackToClose } from "@/components/ui";
import { useMe } from "@/features/auth/api";
import { useTrip } from "@/features/trips/api";
import { ApiError } from "@/lib/api-client";
import { getCountry } from "@/lib/countries";
import type { Photo as PhotoType } from "@/lib/types";
import { openTripEditor, useUI } from "@/lib/ui";
import { cn, formatDateRange, plural } from "@/lib/utils";

export default function TripDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const me = useMe();
  const { data: trip, isPending, isError, error, refetch } = useTrip(id);
  const [lightbox, setLightbox] = useState<number | null>(null);

  useEffect(() => {
    useUI.setState({ viewingTripOwner: trip?.userId ?? null });
    return () => useUI.setState({ viewingTripOwner: null });
  }, [trip?.userId]);

  if (isPending) {
    return (
      <Page>
        <Skeleton className="-mx-4 -mt-5 aspect-[5/4] rounded-none sm:mx-0 sm:mt-0 sm:aspect-[16/9] sm:rounded-[32px]" />
        <Skeleton className="mt-6 h-9 w-2/3" />
        <Skeleton className="mt-3 h-5 w-1/2" />
        <Skeleton className="mt-5 h-20 rounded-[22px]" />
      </Page>
    );
  }
  if (isError) {
    return (
      <Page>
        {error instanceof ApiError && error.status === 404 ? (
          <NotFound title="Trip not found" body="It may have been deleted, or it belongs to a private profile." />
        ) : (
          <ErrorState body="We couldn't load this trip." onRetry={() => refetch()} />
        )}
      </Page>
    );
  }

  const c = getCountry(trip.countryCode);
  const isMine = trip.userId === me.id;
  const dates = formatDateRange(trip.startDate, trip.endDate, true);
  const photos = trip.photos ?? [];
  // Photo credits (e.g. "📷 Photos via Wikimedia Commons: …") are shown as a caption, not as part of the story.
  const [story, credit] = splitCredit(trip.description);

  // The stat row shows the short dates; the full ones are its tooltip and screen-reader text.
  const stats: { icon: LucideIcon; label: string; value: string; full?: string }[] = [
    ...(trip.startDate ? [{ icon: CalendarDays, label: "Dates", value: formatDateRange(trip.startDate, trip.endDate) ?? "", full: dates ?? undefined }] : []),
    ...(trip.cities.length ? [{ icon: MapPin, label: "Cities", value: String(trip.cities.length) }] : []),
    { icon: Images, label: "Photos", value: String(photos.length) },
  ];

  return (
    <Page>
      {/* Cover: full-bleed on phones with the page sliding over it as a rounded sheet; a rounded card from tablets up. */}
      <div className="relative -mx-4 -mt-5 sm:mx-0 sm:mt-0">
        <button
          className="block w-full overflow-hidden sm:rounded-[32px] sm:shadow-card"
          onClick={() => photos.length && setLightbox(0)}
          aria-label={photos.length ? "Open cover photo" : undefined}
          disabled={!photos.length}
        >
          <TripCover photo={trip.cover} size="full" eager flag={c?.flag ?? "🌍"} className="aspect-[5/4] w-full sm:aspect-[16/9] [&>span]:text-8xl" />
        </button>
        <div className="absolute top-3 left-4 max-w-[calc(100%-2rem)] sm:top-4 sm:left-4">
          <BackLink overlay fallback={isMine ? "/trips" : `/u/${trip.author?.username ?? ""}`} label={c?.name ?? "Back"} />
        </div>
      </div>

      <div className="relative -mx-4 -mt-8 rounded-t-[32px] bg-bg px-4 pt-6 sm:mx-0 sm:mt-6 sm:rounded-none sm:bg-transparent sm:px-0 sm:pt-0">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Link
              href={`/explore/${trip.countryCode.toLowerCase()}`}
              className="mb-2 inline-flex min-h-9 items-center gap-2 rounded-full bg-surface px-3 text-sm font-bold text-fg shadow-soft hover:text-brand"
            >
              <span className="text-lg leading-none" aria-hidden>
                {c?.flag}
              </span>{" "}
              {c?.name}
            </Link>
            <h1 className="text-[28px] leading-tight font-extrabold tracking-tight break-words sm:text-4xl">{trip.title || c?.name}</h1>
            {trip.cities.length > 0 && (
              <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
                <MapPin className="size-4 shrink-0" aria-hidden /> <span className="min-w-0 break-words">{trip.cities.join(" → ")}</span>
              </p>
            )}
          </div>
          {isMine && (
            // Wrapped: a "hidden" class on the button itself loses to the button's own inline-flex.
            <div className="hidden shrink-0 sm:block">
              <Button variant="secondary" onClick={() => openTripEditor({ tripId: trip.id })}>
                <Pencil className="size-4" /> Edit Trip
              </Button>
            </div>
          )}
        </div>

        {/* Stat row */}
        <dl className={cn("mt-5 grid gap-2 rounded-[22px] bg-surface px-5 py-4 shadow-card dark:border dark:border-border", stats.length === 3 ? "grid-cols-[1.7fr_1fr_1fr]" : stats.length === 2 ? "grid-cols-[1.7fr_1fr]" : "grid-cols-1")}>
          {stats.map(({ icon: Icon, label, value, full }) => (
            <div key={label} className="min-w-0">
              <dt className="flex items-center gap-1 text-xs text-muted">
                <Icon className="size-3.5 shrink-0" aria-hidden /> {label}
              </dt>
              <dd className="mt-0.5 text-lg leading-snug font-extrabold tracking-tight tabular-nums" title={full ?? value}>
                {full ? (
                  <>
                    <span aria-hidden>{value}</span>
                    <span className="sr-only">{full}</span>
                  </>
                ) : (
                  value
                )}
              </dd>
            </div>
          ))}
        </dl>

        {!isMine && trip.author && (
          <Link href={`/u/${trip.author.username}`} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-surface py-1 pr-4 pl-1 text-sm font-semibold shadow-soft">
            <Avatar user={trip.author} size={32} /> {trip.author.firstName} {trip.author.lastName}
          </Link>
        )}

        {story && (
          <blockquote className="mt-5 rounded-[22px] bg-surface px-5 py-4 leading-relaxed break-words whitespace-pre-line text-fg shadow-card dark:border dark:border-border">
            “{story}”
          </blockquote>
        )}

        <section className="mt-7" aria-labelledby="gallery">
          <h2 id="gallery" className="mb-3 text-[17px] font-extrabold tracking-tight">
            Photos <span className="text-sm font-medium text-muted">· {plural(photos.length, "photo")}</span>
          </h2>
          {photos.length === 0 ? (
            <div className="rounded-[22px] border border-dashed border-border bg-surface/60 px-6 py-8 text-center text-sm text-muted">
              No photos yet.
              {isMine && (
                <button className="ml-1 font-bold text-brand hover:underline" onClick={() => openTripEditor({ tripId: trip.id })}>
                  Add some
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {photos.map((p, i) => (
                <button key={p.id} onClick={() => setLightbox(i)} className="overflow-hidden rounded-2xl" aria-label={`Open photo ${i + 1} of ${photos.length}`}>
                  <Photo photo={p} className="aspect-square w-full transition duration-300 hover:scale-[1.03]" />
                </button>
              ))}
            </div>
          )}
          {credit && <p className="mt-3 text-xs text-muted">{credit}</p>}
        </section>
      </div>

      {isMine && (
        <>
          {/* Phones: the main action floats as a pill above the tab bar. */}
          <div className="h-16 sm:hidden" aria-hidden />
          {/* Portaled: the page's entrance animation (a transform) would otherwise pin "fixed" to the page, not the screen. */}
          {typeof document !== "undefined" &&
            createPortal(
            <div className="fixed inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-30 sm:hidden">
              <Button size="lg" className="w-full shadow-glow" onClick={() => openTripEditor({ tripId: trip.id })}>
                <Pencil className="size-4" /> Edit Trip
              </Button>
            </div>,
            document.body,
          )}
        </>
      )}

      {lightbox !== null && <Lightbox photos={photos} index={lightbox} onIndex={setLightbox} onClose={() => setLightbox(null)} />}
    </Page>
  );
}

function splitCredit(description: string): [string, string | null] {
  const i = description.lastIndexOf("📷");
  if (i === -1) return [description, null];
  return [description.slice(0, i).trim(), description.slice(i).trim()];
}

function Lightbox({
  photos,
  index,
  onIndex,
  onClose,
}: {
  photos: PhotoType[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const n = photos.length;
  useBackToClose(true, onClose);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onIndex((index - 1 + n) % n);
      if (e.key === "ArrowRight") onIndex((index + 1) % n);
    };
    document.addEventListener("keydown", onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [index, n, onClose, onIndex]);

  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="animate-fade fixed inset-0 z-[70] flex items-center justify-center bg-black/90" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}>
        <Photo key={photos[index].id} photo={photos[index]} size="full" eager className="h-[78dvh] w-[92vw] max-w-5xl rounded-xl bg-transparent [&_img]:object-contain" emojiSize="text-9xl" />
      </div>
      <button aria-label="Close" autoFocus className="absolute top-4 right-4 flex size-11 items-center justify-center rounded-full bg-white/10 text-white" onClick={onClose}>
        <X className="size-6" />
      </button>
      {n > 1 && (
        <>
          <button aria-label="Previous photo" className="absolute left-3 flex size-12 items-center justify-center rounded-full bg-white/10 text-white" onClick={stop(() => onIndex((index - 1 + n) % n))}>
            <ChevronLeft className="size-7" />
          </button>
          <button aria-label="Next photo" className="absolute right-3 flex size-12 items-center justify-center rounded-full bg-white/10 text-white" onClick={stop(() => onIndex((index + 1) % n))}>
            <ChevronRight className="size-7" />
          </button>
          <p className="absolute bottom-5 text-sm text-white/70" aria-live="polite">
            {index + 1} / {n}
          </p>
        </>
      )}
    </div>,
    document.body,
  );
}
