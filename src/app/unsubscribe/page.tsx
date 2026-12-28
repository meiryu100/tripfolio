"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { z } from "zod";
import { AuthLayout } from "@/components/auth-layout";
import { Button, buttonClass, FormError } from "@/components/ui";
import { api, errorMessage } from "@/lib/api-client";

const KINDS: Record<string, string> = { follows: "new followers", messages: "new messages" };

/** Opened from an email's "Turn it off" link. Asks first, because mail scanners open links by themselves. */
function Unsubscribe() {
  const params = useSearchParams();
  const token = params.get("t");
  const kind = params.get("k") ?? "";
  const about = KINDS[kind];
  const [state, setState] = useState<"ask" | "busy" | "done">("ask");
  const [error, setError] = useState<string | null>(null);

  const turnOff = async () => {
    setState("busy");
    setError(null);
    try {
      await api.post(`/api/unsubscribe?${new URLSearchParams({ t: token ?? "", k: kind })}`);
      setState("done");
    } catch (e) {
      setError(errorMessage(e));
      setState("ask");
    }
  };

  const settings = (
    <Link href="/settings" className={buttonClass("secondary", "lg", "w-full")}>
      Email settings
    </Link>
  );
  // A mail app or a copy-paste can cut the link, leaving a token the API would reject.
  if (!z.uuid().safeParse(token).success || !about) {
    return (
      <AuthLayout keepSignedIn title="This link isn't complete" subtitle="Open it again from the email, or change your emails in Settings.">
        {settings}
      </AuthLayout>
    );
  }
  if (state === "done") {
    return (
      <AuthLayout keepSignedIn title="Done" subtitle={`We won't email you about ${about} any more. You can turn it back on in Settings.`}>
        {settings}
      </AuthLayout>
    );
  }
  return (
    <AuthLayout keepSignedIn title="Turn off these emails?" subtitle={`You'll stop getting emails about ${about}. You'll still see them on Tripfolio.`}>
      <div className="grid gap-3">
        <FormError message={error} />
        <Button size="lg" onClick={turnOff} loading={state === "busy"}>
          Turn off
        </Button>
      </div>
    </AuthLayout>
  );
}

export default function UnsubscribePage() {
  return (
    <Suspense>
      <Unsubscribe />
    </Suspense>
  );
}
