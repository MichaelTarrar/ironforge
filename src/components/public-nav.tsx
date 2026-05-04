"use client";

import Link from "next/link";
import * as React from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client-api";
import { roleHomePath, type AccessSession } from "@/lib/access-control";

export function PublicNav() {
  const [dashboardHref, setDashboardHref] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    api<{ user: AccessSession }>("/api/auth/me")
      .then((data) => {
        if (active) setDashboardHref(roleHomePath(data.user));
      })
      .catch(() => {
        if (active) setDashboardHref(null);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
      <Link href="/" className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-md bg-lime-300 font-black text-black">IF</span>
        <span>
          <span className="block text-sm font-black uppercase tracking-[0.18em] text-white">IronForge</span>
          <span className="text-xs text-zinc-500">Performance command center</span>
        </span>
      </Link>
      <div className="hidden items-center gap-5 text-sm text-zinc-300 md:flex">
        <Link href="/" className="hover:text-white">Home</Link>
        <Link href="/why-choose-us" className="hover:text-white">Why Choose Us</Link>
        <Link href="/coaching" className="hover:text-white">Coaching</Link>
        <Link href="/subscriptions" className="hover:text-white">Subscriptions</Link>
        <Link href="/about" className="hover:text-white">About</Link>
      </div>
      <div className="flex items-center gap-2">
        {dashboardHref ? (
          <Link href={dashboardHref}>
            <Button size="sm">Back to Dashboard <ArrowRight className="h-4 w-4" /></Button>
          </Link>
        ) : (
          <>
            <Link href="/login">
              <Button variant="secondary" size="sm">Login</Button>
            </Link>
            <Link href="/register">
              <Button size="sm">Join Now <ArrowRight className="h-4 w-4" /></Button>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
