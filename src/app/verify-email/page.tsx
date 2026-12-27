"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AuthLayout } from "@/components/auth-layout";
import { Button, FormError, Input, buttonClass } from "@/components/ui";
import { meKey, useVerifyEmail } from "@/features/auth/api";
import { changePassword } from "@/features/settings/api";
import { ApiError, errorMessage } from "@/lib/api-client";
import { appHome } from "@/lib/app-home";
import { toast } from "@/lib/ui";
import type { Me } from "@/lib/types";

const nextPage = (me: Me) => (me.onboarded ? appHome() : "/onboarding");

/** Signing up twice with different passwords leaves the account with none (see `register`). */
const needsPassword = (me: Me) => !me.hasPassword && !me.googleLinked && !me.facebookLinked;

function SetPassword({ me }: { me: Me }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) return setError({ message: "Passwords don't match.", field: "confirm" });
    setBusy(true);
    setError(null);
    try {
      await changePassword("", password);
      await qc.invalidateQueries({ queryKey: meKey });
      toast("Password set ✓");
      router.replace(nextPage(me));
    } catch (err) {
      setError(err instanceof ApiError ? { message: err.message, field: err.field } : { message: errorMessage(err) });
      setBusy(false);
    }
  };

  return (
    <AuthLayout keepSignedIn title="Set your password" subtitle="Your email is confirmed. Choose the password you'll log in with.">
      <form onSubmit={submit} className="grid gap-4">
        <Input label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint="At least 8 characters" error={error?.field === "next" ? error.message : undefined} />
        <Input label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={error?.field === "confirm" ? error.message : undefined} />
        {error && !error.field && <FormError message={error.message} />}
        <Button type="submit" size="lg" loading={busy} disabled={!password || !confirm}>
          Set password
        </Button>
        <Link href={nextPage(me)} className={buttonClass("ghost", "lg", "w-full")}>
          Skip for now
        </Link>
      </form>
    </AuthLayout>
  );
}

/** The link from the sign-up email: confirms the address, signs in and continues to onboarding. */
function VerifyEmail() {
  const token = useSearchParams().get("token") ?? "";
  const router = useRouter();
  const verify = useVerifyEmail();
  // The link works once; don't send it twice (React runs effects twice in development).
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    verify.mutate(token, {
      onSuccess: ({ me }) => {
        if (!needsPassword(me)) router.replace(nextPage(me));
      },
    });
  }, [token, verify, router]);

  if (!token || verify.isError) {
    return (
      <AuthLayout
        keepSignedIn
        title="This link didn't work"
        subtitle={verify.isError ? errorMessage(verify.error) : "The link is missing its code."}
      >
        <p className="mb-4 text-sm text-muted">
          Links work once and for 24 hours. Log in with your email and password and we&apos;ll offer to send a new one. If
          that doesn&apos;t work, use “Forgot password?” on the login page.
        </p>
        <Link href="/login" className={buttonClass("primary", "lg", "w-full")}>
          Go to log in
        </Link>
      </AuthLayout>
    );
  }

  if (verify.data && needsPassword(verify.data.me)) return <SetPassword me={verify.data.me} />;

  return (
    <AuthLayout keepSignedIn title="Confirming your email…">
      <p className="text-sm text-muted">This only takes a second.</p>
    </AuthLayout>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}
