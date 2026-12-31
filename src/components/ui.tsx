"use client";

import { AlertTriangle, Compass, Loader2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type ComponentProps,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import type { UserSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { buttonClass, type Size, type Variant } from "./button-class";
import { SkyScene } from "./illustrations";

// ─── Button ──────────────────────────────────────────────────────────────────

export { buttonClass };

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, className, children, disabled, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={buttonClass(variant, size, className)}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
});

/** AI-native loading indicator: a 3-dot pulse. */
export function Spinner({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <span role="status" aria-label={label} className={cn("typing-dots text-brand", className)}>
      <span />
      <span />
      <span />
    </span>
  );
}

// ─── Form fields ─────────────────────────────────────────────────────────────

const inputClass =
  "w-full rounded-2xl border border-border bg-surface px-4 text-base text-fg shadow-[inset_0_1px_2px_rgb(30_80_150/0.05)] placeholder:text-muted/80 outline-none transition duration-200 focus:border-brand focus:ring-4 focus:ring-brand/15 aria-invalid:border-danger aria-invalid:ring-danger/15";

interface FieldProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldProps & { trailing?: ReactNode }>(
  function Input({ label, error, hint, optional, className, id, trailing, ...props }, ref) {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
      <div className={className}>
        <label htmlFor={inputId} className="mb-1.5 flex items-baseline justify-between text-sm font-medium">
          {label}
          {optional && <span className="text-xs font-normal text-muted">Optional</span>}
        </label>
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-err` : undefined}
            className={cn(inputClass, "h-12")}
            // Inline: inputClass already sets px-4, and cn doesn't merge Tailwind classes.
            style={trailing ? { paddingInlineEnd: "3.25rem" } : undefined}
            {...props}
          />
          {trailing && <div className="absolute inset-y-0 end-1 flex items-center">{trailing}</div>}
        </div>
        {error ? (
          <p id={`${inputId}-err`} className="mt-1.5 text-sm text-danger">
            {error}
          </p>
        ) : hint ? (
          <p className="mt-1.5 text-xs text-muted">{hint}</p>
        ) : null}
      </div>
    );
  },
);

export function Textarea({
  label,
  error,
  optional,
  className,
  id,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1.5 flex items-baseline justify-between text-sm font-medium">
        {label}
        {optional && <span className="text-xs font-normal text-muted">Optional</span>}
      </label>
      <textarea
        id={inputId}
        aria-invalid={error ? true : undefined}
        className={cn(inputClass, "min-h-24 resize-y py-2.5")}
        {...props}
      />
      {error && <p className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      {message}
    </div>
  );
}

// ─── Avatar ──────────────────────────────────────────────────────────────────

const AVATAR_HUES = [210, 150, 20, 280, 340, 45, 190, 100];

export function Avatar({
  user,
  size = 40,
  className,
}: {
  user: Pick<UserSummary, "firstName" | "lastName" | "avatarUrl" | "id"> | null;
  size?: number;
  className?: string;
}) {
  const initials = user ? `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase() : "?";
  const hue = user ? AVATAR_HUES[[...user.id].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_HUES.length] : 0;
  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold", className)}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: user?.avatarUrl ? undefined : `linear-gradient(135deg, hsl(${hue} 70% 62%), hsl(${hue + 30} 70% 48%))`,
        color: "white",
      }}
    >
      {user?.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.avatarUrl} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        <span aria-hidden>{initials}</span>
      )}
    </span>
  );
}

export function Flag({ emoji, className }: { emoji: string; className?: string }) {
  return (
    <span className={cn("inline-block leading-none", className)} aria-hidden>
      {emoji}
    </span>
  );
}

// ─── States ──────────────────────────────────────────────────────────────────

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-surface-2", className)} />;
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("animate-rise flex flex-col items-center rounded-3xl bg-surface px-6 py-10 text-center shadow-card", className)}>
      {/* A small pastel scene with the state's icon in a white chip on top. */}
      <div className="relative mb-4" aria-hidden>
        <SkyScene plane={false} className="w-36" />
        <div className="absolute -bottom-1 left-1/2 flex size-12 -translate-x-1/2 items-center justify-center rounded-full bg-surface text-brand shadow-soft [&>svg]:size-6">
          {icon}
        </div>
      </div>
      <p className="font-heading text-lg font-bold tracking-tight">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong.",
  body,
  onRetry,
}: {
  title?: string;
  body?: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="animate-rise flex flex-col items-center rounded-3xl bg-surface px-6 py-10 text-center shadow-card">
      <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
        <AlertTriangle className="size-6" />
      </div>
      <p className="font-heading text-lg font-bold tracking-tight">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>}
      {onRetry && (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function NotFound({ title, body }: { title: string; body?: string }) {
  return (
    <EmptyState
      icon={<Compass />}
      title={title}
      body={body}
      action={
        <Link href="/home" className={buttonClass("secondary")}>
          Back home
        </Link>
      }
    />
  );
}

// ─── Modal / bottom sheet ────────────────────────────────────────────────────

// Open sheets, innermost last — only the top one reacts to Escape.
const sheetStack: symbol[] = [];

// History entry ids pushed by open overlays, innermost last (see useBackToClose).
const backStack: string[] = [];
const BACK_KEY = "tfOverlay";
let backCounter = 0;

/**
 * While `active`, the phone's Back button (or a swipe back) closes the overlay instead of leaving the
 * page: opening pushes one history entry, popping it calls `onClose`. When the overlay closes any other
 * way, its entry is removed again so Back works as usual. A tap inside an overlay that opens another
 * page must go through `navigateFromOverlay` (or `OverlayLink`), or that removal cancels the navigation.
 */
export function useBackToClose(active: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!active) return;
    const id = `o${++backCounter}`;
    let gone = false;
    // Keep Next's own history state, or its popstate handler would reload the page.
    window.history.pushState({ ...window.history.state, [BACK_KEY]: id }, "", window.location.href);
    backStack.push(id);

    const onPop = () => {
      if (gone || !backStack.includes(id)) return;
      // Our entry is gone when we landed below it: on a lower overlay's entry, or on none.
      const landed = backStack.indexOf(window.history.state?.[BACK_KEY]);
      if (backStack.indexOf(id) > landed) {
        gone = true;
        backStack.splice(backStack.indexOf(id), 1);
        closeRef.current();
      }
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      // Not in the stack: already popped by Back, or taken out by navigateFromOverlay.
      if (gone || !backStack.includes(id)) return;
      backStack.splice(backStack.indexOf(id), 1);
      // Closed by X / Save / Escape: drop our entry, unless a navigation already moved on.
      setTimeout(() => {
        if (window.history.state?.[BACK_KEY] === id) window.history.back();
      }, 0);
    };
  }, [active]);
}

/**
 * Open another page from inside an overlay. The overlays' history entries are removed first and
 * `navigate` runs only once that has happened. Call it before closing the overlay.
 */
export function navigateFromOverlay(navigate: () => void) {
  const top = backStack[backStack.length - 1];
  if (!top || window.history.state?.[BACK_KEY] !== top) return navigate();
  const entries = backStack.splice(0).length;
  // The timeout lets Next's own popstate handler finish first.
  window.addEventListener("popstate", () => setTimeout(navigate, 0), { once: true });
  window.history.go(-entries);
}

/** A `Link` inside an overlay; `onClick` should close the overlay. */
export function OverlayLink({ href, onClick, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const router = useRouter();
  return (
    <Link
      {...props}
      href={href}
      onClick={(e) => {
        // Modified clicks open a new tab and leave this page alone.
        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          navigateFromOverlay(() => router.push(href));
        }
        onClick?.(e);
      }}
    />
  );
}

/** Centered dialog on desktop, bottom sheet on mobile. */
export function Sheet({
  open,
  onClose,
  children,
  label,
  className,
  z = 50,
  tone = "surface",
  handle = true,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
  className?: string;
  z?: number;
  /** "page": the near-white page color, so white cards inside stand out. */
  tone?: "surface" | "page";
  /** The drag handle on phones (off when the content draws its own). */
  handle?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useBackToClose(open, () => closeRef.current());

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const token = Symbol();
    sheetStack.push(token);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && sheetStack[sheetStack.length - 1] === token) closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    if (panel.current && !panel.current.contains(document.activeElement)) panel.current.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      sheetStack.splice(sheetStack.indexOf(token), 1);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 flex items-end justify-center sm:items-center sm:p-6" style={{ zIndex: z }}>
      <div className="animate-fade absolute inset-0 bg-[#11233f]/30 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cn(
          "animate-sheet relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[32px] shadow-float outline-none sm:max-w-lg sm:rounded-[32px] dark:border dark:border-border",
          tone === "page" ? "bg-bg" : "bg-surface",
          className,
        )}
      >
        {handle && <div className="mx-auto mt-3 h-1.5 w-11 shrink-0 rounded-full bg-border sm:hidden" />}
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function SheetClose({ onClick, className, raised }: { onClick: () => void; className?: string; raised?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-label="Close"
      className={cn(
        "flex items-center justify-center rounded-full transition",
        // raised: a white round button with a soft shadow, for sitting on a picture or map.
        raised ? "size-10 bg-surface text-fg shadow-soft hover:bg-surface-2" : "size-9 text-muted hover:bg-surface-2 hover:text-fg",
        className,
      )}
    >
      <X className="size-5" />
    </button>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition duration-200 before:absolute before:-inset-x-1 before:-inset-y-2.5 before:content-['']",
        checked ? "bg-brand" : "bg-surface-2 shadow-pressed",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform",
          checked && "translate-x-5",
        )}
      />
    </button>
  );
}
