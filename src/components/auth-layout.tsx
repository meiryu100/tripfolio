"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useMeQuery } from "@/features/auth/api";
import { safeNext } from "@/lib/safe-next";
import { SkyScene } from "./illustrations";
import { Logo } from "./logo";
import { appHome } from "@/lib/app-home";

/**
 * Card layout for login/register. Signed-in visitors are sent into the app, unless the page
 * signs someone in itself (`keepSignedIn`, e.g. confirming an email while another account is open).
 */
export function AuthLayout({
  title,
  subtitle,
  keepSignedIn = false,
  children,
}: {
  title: string;
  subtitle?: string;
  keepSignedIn?: boolean;
  children: ReactNode;
}) {
  const me = useMeQuery().data;
  const router = useRouter();
  useEffect(() => {
    if (!me || keepSignedIn) return;
    // Honour ?next= (only same-site paths) so login returns to the page you came from.
    const next = new URLSearchParams(window.location.search).get("next");
    const safe = safeNext(next, window.location.origin) ?? appHome();
    router.replace(me.onboarded ? safe : "/onboarding");
  }, [me, router, keepSignedIn]);

  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-8">
      <Logo />
      <div className="animate-rise relative mt-24 w-full max-w-md rounded-[32px] bg-surface p-6 pt-14 shadow-float sm:p-8 sm:pt-16 dark:border dark:border-border">
        {/* Pastel scene peeking over the card */}
        <SkyScene className="pointer-events-none absolute -top-24 left-1/2 w-44 -translate-x-1/2" />
        <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
