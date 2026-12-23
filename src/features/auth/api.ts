"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { currentCampaign } from "@/features/campaign/campaign-steps";
import { api } from "@/lib/api-client";
import type { Me } from "@/lib/types";

export const meKey = ["me"] as const;

/** `poll` (ms) keeps badges like unread messages fresh while the app is open. */
export function useMeQuery(poll?: number) {
  return useQuery({
    queryKey: meKey,
    queryFn: () => api.get<{ me: Me | null }>("/api/auth/me").then((r) => r.me),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    refetchInterval: poll,
  });
}

/** The signed-in user. Only use inside the authenticated area (the layout guarantees it). */
export function useMe(): Me {
  const { data } = useMeQuery();
  if (!data) throw new Error("useMe() used outside the authenticated area");
  return data;
}

export function useSetMe() {
  const qc = useQueryClient();
  return (me: Me | null) => qc.setQueryData(meKey, me);
}

export function useLogin() {
  const setMe = useSetMe();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string }) => api.post<{ me: Me }>("/api/auth/login", input),
    onSuccess: ({ me }) => {
      qc.clear();
      setMe(me);
    },
  });
}

/** Sign-up only sends a confirmation link; the user is signed in by `useVerifyEmail`. */
export function useRegister() {
  return useMutation({
    mutationFn: (input: { email: string; password: string; ref?: string }) =>
      api.post("/api/auth/register", { ...input, campaign: currentCampaign() }),
  });
}

export function useVerifyEmail() {
  const setMe = useSetMe();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => api.post<{ me: Me }>("/api/auth/verify-email", { token }),
    onSuccess: ({ me }) => {
      qc.clear();
      setMe(me);
    },
  });
}

export const resendVerification = (email: string) => api.post("/api/auth/resend-verification", { email, campaign: currentCampaign() });

export function useLogout() {
  return useMutation({
    mutationFn: () => api.post("/api/auth/logout"),
    // A full page load drops every cached query, the signed-in user included. Clearing the cache
    // here instead re-rendered the page we were leaving without a user, which threw in useMe().
    onSettled: () => window.location.replace("/login"),
  });
}

export function useProviders() {
  return useQuery({
    queryKey: ["providers"],
    queryFn: () => api.get<{ google: boolean }>("/api/auth/providers"),
    staleTime: Infinity,
  });
}

export const requestPasswordReset = (email: string) => api.post("/api/auth/forgot-password", { email });
export const resetPassword = (token: string, password: string) => api.post("/api/auth/reset-password", { token, password });
