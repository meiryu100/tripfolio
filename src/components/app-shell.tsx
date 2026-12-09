"use client";

import { Bell, Compass, Heart, Home, Luggage, Map, Search, Send, Settings, User, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useMe, useMeQuery } from "@/features/auth/api";
import { SearchDialog } from "@/features/explore/search-dialog";
import { isPhone } from "@/lib/app-home";
import { openCountry, useUI } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { InstallHint } from "./install-hint";
import { Logo } from "./logo";
import { Avatar } from "./ui";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const SIDEBAR: NavItem[] = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/trips", label: "My Trips", icon: Luggage },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/friends", label: "Friends", icon: Users },
  { href: "/messages", label: "Messages", icon: Send },
  { href: "/notifications", label: "Notifications", icon: Bell },
];

// Phones: the map comes first (like a travel-map app); Home stays one tap away on the top bar's logo.
const BOTTOM: NavItem[] = [
  { href: "/map", label: "Map", icon: Map },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/trips", label: "Trips", icon: Luggage },
  { href: "/profile", label: "Profile", icon: User },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const me = useMe();
  useMeQuery(45_000); // keeps the message and notification badges fresh
  const unreadMessages = me.unreadMessages + me.messageRequests;
  const [searchOpen, setSearchOpen] = useState(false);
  const viewing = useUI((s) => s.viewingTripOwner);
  const isOwnTrip = viewing === null || viewing === me.id;
  const profileActive = isActive(pathname, "/profile") || pathname.startsWith(`/u/${me.username}`);

  // Show the unread count in the tab title, e.g. "(2) Tripfolio". Next.js rewrites <title> on
  // navigation, so re-apply the prefix whenever the title changes.
  useEffect(() => {
    const prefix = unreadMessages > 0 ? `(${unreadMessages}) ` : "";
    const apply = () => {
      const base = document.title.replace(/^\(\d+\) /, "");
      if (document.title !== prefix + base) document.title = prefix + base;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      document.title = document.title.replace(/^\(\d+\) /, "");
    };
  }, [unreadMessages]);

  // Phones: the bottom bar slides away while scrolling down and returns on any scroll up (like Instagram).
  const [navHidden, setNavHidden] = useState(false);
  const [navPath, setNavPath] = useState(pathname);
  if (navPath !== pathname) {
    setNavPath(pathname);
    setNavHidden(false);
  }
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const atTop = y <= 8;
      const atBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 8;
      if (atTop || atBottom) {
        setNavHidden(false);
        lastY = y;
        return;
      }
      const delta = y - lastY;
      if (Math.abs(delta) < 6) return; // ignore small jitters
      setNavHidden(delta > 0);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // ⌘K / Ctrl+K opens global search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-dvh">
      {/* Desktop: a floating white pill top bar */}
      <div className="pointer-events-none sticky top-0 z-30 hidden px-3 pt-3 md:block">
        <header className="pointer-events-auto mx-auto flex max-w-7xl items-center gap-2 rounded-full bg-surface py-2 pr-2 pl-4 shadow-card dark:border dark:border-border">
          <Logo href="/home" className="mr-1 shrink-0 [&_img]:h-8" />
          <nav className="flex min-w-0 flex-1 items-center justify-center gap-0.5" aria-label="Main">
            {SIDEBAR.filter((item) => item.href !== "/notifications").map((item) => (
              <TopLink
                key={item.href}
                {...item}
                // Someone else's trip page shouldn't light up "My Trips".
                active={isActive(pathname, item.href) && !(item.href === "/trips" && pathname !== "/trips" && !isOwnTrip)}
                badge={item.href === "/friends" ? me.pendingRequests : item.href === "/messages" ? unreadMessages : 0}
              />
            ))}
          </nav>
          <button
            onClick={() => setSearchOpen(true)}
            aria-label="Search"
            className="flex h-10 shrink-0 items-center gap-2 rounded-full bg-surface-2 px-3 text-sm text-muted transition duration-200 hover:text-fg xl:w-52 xl:px-4"
          >
            <Search className="size-[18px]" aria-hidden />
            <span className="hidden flex-1 text-left xl:inline">Search</span>
            <kbd className="hidden font-sans text-xs font-bold xl:inline">⌘K</kbd>
          </button>
          <IconButton label="Notifications" href="/notifications" badge={me.unreadNotifications} active={isActive(pathname, "/notifications")}>
            <Bell className="size-[19px]" />
          </IconButton>
          <IconButton label="Settings" href="/settings" active={isActive(pathname, "/settings")}>
            <Settings className="size-[19px]" />
          </IconButton>
          <Link
            href="/profile"
            aria-label="Your profile"
            aria-current={profileActive ? "page" : undefined}
            className={cn("shrink-0 rounded-full transition", profileActive && "ring-2 ring-brand ring-offset-2 ring-offset-surface")}
          >
            <Avatar user={me} size={40} />
          </Link>
        </header>
      </div>

      <InstallHint />
      <div className="min-w-0 pb-28 md:pb-0">
        {/* Mobile top bar: search, friends, notifications, messages (the bottom bar holds the main sections) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-[color-mix(in_oklab,var(--bg-top)_82%,transparent)] px-4 backdrop-blur-md md:hidden">
          <Logo href="/home" className="[&_img]:h-8" />
          <div className="flex items-center gap-2">
            <IconButton label="Search" onClick={() => setSearchOpen(true)} raised>
              <Search className="size-[19px]" />
            </IconButton>
            <IconButton label="Friends" href="/friends" badge={me.pendingRequests} raised>
              <Users className="size-[19px]" />
            </IconButton>
            <IconButton label="Notifications" href="/notifications" badge={me.unreadNotifications} raised>
              <Bell className="size-[19px]" />
            </IconButton>
            <IconButton label="Messages" href="/messages" badge={unreadMessages} raised>
              <Send className="size-[19px]" />
            </IconButton>
          </div>
        </header>
        {children}
      </div>

      {/* Mobile: a floating white pill; the current section is a solid blue pill with its name */}
      <nav
        aria-label="Main"
        inert={navHidden}
        className={cn(
          "fixed inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 flex h-16 items-center justify-between rounded-full bg-surface px-2.5 shadow-float transition-transform duration-300 ease-out motion-reduce:transition-none md:hidden dark:border dark:border-border",
          navHidden && "translate-y-[calc(100%+1.5rem+env(safe-area-inset-bottom))]",
        )}
      >
        {BOTTOM.map(({ href, label, icon: Icon }) => {
          const active = href === "/profile" ? profileActive || isActive(pathname, "/settings") : isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center justify-center rounded-full text-sm font-bold transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                active ? "gap-2 bg-brand px-4 text-brand-fg shadow-soft" : "w-12 text-muted hover:text-fg",
              )}
            >
              <Icon className="size-[21px] shrink-0" strokeWidth={active ? 2.2 : 1.8} aria-hidden />
              <span className={active ? undefined : "sr-only"}>{label}</span>
            </Link>
          );
        })}
      </nav>

      <SearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        // On a phone's map, a country result opens its sheet right there (the map has no "Find a country" box there).
        onPickCountry={(code) => {
          if (pathname !== "/map" || !isPhone()) return false;
          openCountry(code, me.username);
          return true;
        }}
      />
    </div>
  );
}

function TopLink({ href, label, icon: Icon, active, badge = 0 }: NavItem & { active: boolean; badge?: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      title={label}
      className={cn(
        "relative flex h-10 shrink-0 items-center gap-2 rounded-full px-3 text-sm whitespace-nowrap transition duration-200",
        active ? "bg-brand font-bold text-brand-fg shadow-soft" : "font-semibold text-muted hover:bg-surface-2 hover:text-fg",
      )}
    >
      <Icon className="size-[18px] shrink-0 lg:hidden" aria-hidden />
      <span className="sr-only lg:not-sr-only">{label}</span>
      {badge > 0 && <Badge count={badge} label={label} className="absolute -top-0.5 -right-0.5 lg:static" />}
    </Link>
  );
}

function IconButton({
  label,
  href,
  onClick,
  badge = 0,
  active,
  raised,
  children,
}: {
  label: string;
  href?: string;
  onClick?: () => void;
  badge?: number;
  active?: boolean;
  /** Phones: a white round button with a soft shadow, sitting on the sky wash. */
  raised?: boolean;
  children: ReactNode;
}) {
  const cls = cn(
    "relative flex size-10 shrink-0 items-center justify-center rounded-full transition duration-200",
    active ? "bg-brand text-brand-fg" : raised ? "bg-surface text-fg shadow-soft hover:bg-surface-2" : "bg-surface-2 text-fg hover:text-brand",
    // Keep a 44px touch target around the 40px circle.
    "before:absolute before:-inset-0.5 before:content-['']",
  );
  const inner = (
    <>
      {children}
      {badge > 0 && <Badge count={badge} label={label} className="absolute -top-1 -right-1" />}
    </>
  );
  return href ? (
    <Link href={href} aria-label={label} aria-current={active ? "page" : undefined} className={cls}>
      {inner}
    </Link>
  ) : (
    <button onClick={onClick} aria-label={label} className={cls}>
      {inner}
    </button>
  );
}

function Badge({ count, label, className }: { count: number; label: string; className?: string }) {
  return (
    <span
      aria-label={`${count} new in ${label}`}
      className={cn(
        "flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[11px] leading-none font-bold text-white ring-2 ring-surface",
        className,
      )}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}

/** Standard page container + header used by every authenticated screen. */
export function Page({
  title,
  subtitle,
  actions,
  back,
  children,
  wide,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  back?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <main className={cn("animate-rise mx-auto w-full px-4 pt-5 pb-10 sm:px-6 md:pt-8", wide ? "max-w-6xl" : "max-w-3xl")}>
      {back}
      {(title || actions) && (
        <header className="mb-6 flex items-end justify-between gap-4">
          <div className="min-w-0">
            {title && <h1 className="text-[28px] leading-tight font-extrabold tracking-tight sm:text-4xl">{title}</h1>}
            {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </main>
  );
}
