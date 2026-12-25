"use client";

import Link from "next/link";
import * as React from "react";
import { ArrowRight } from "lucide-react";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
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
    <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
      <Brand />
      <div className="hidden items-center gap-5 text-sm text-soft md:flex">
        <Link href="/coaching" className="hover:text-primary">Coaching</Link>
        <Link href="/subscriptions" className="hover:text-primary">Plans</Link>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        {dashboardHref ? (
          <Link href={dashboardHref}>
            <Button size="sm">Dashboard <ArrowRight className="h-4 w-4" /></Button>
          </Link>
        ) : (
          <>
            <Link href="/login">
              <Button variant="secondary" size="sm">Log in</Button>
            </Link>
            <Link href="/register">
              <Button size="sm">Sign up</Button>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
