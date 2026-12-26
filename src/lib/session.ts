"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { roleHomePath, type AccessSession } from "./access-control";
import { api } from "./client-api";

export type Me = { user: AccessSession & { displayName: string; username: string }; permissions: string[] };

/** The signed-in user, shared by every component on the page. Visitors get no data. */
export function useMe() {
  return useQuery({ queryKey: ["me"], queryFn: () => api<Me>("/api/auth/me"), retry: false, staleTime: 60_000 });
}

export function useSignIn() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return async (credentials: { email: string; password: string }) => {
    const { user } = await api<{ user: AccessSession }>("/api/auth/login", { method: "POST", body: JSON.stringify(credentials) });
    // Drop anything cached for a previous account before showing this one.
    queryClient.clear();
    const home = roleHomePath(user);
    router.push(home === "/dashboard" && !user.onboardingCompleted ? "/onboarding/athletic-profile" : home);
  };
}

export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => null);
    queryClient.clear();
    router.push("/login");
  };
}
