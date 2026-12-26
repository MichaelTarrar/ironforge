"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { roleHomePath } from "@/lib/access-control";
import { useMe } from "@/lib/session";

const links = [
  { href: "/#training", label: "Training" },
  { href: "/#nutrition", label: "Nutrition" },
  { href: "/coaching", label: "Coaching" },
  { href: "/subscriptions", label: "Plans" },
  { href: "/#demo", label: "Demo" },
];

export function PublicNav() {
  const me = useMe();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-background">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Brand />
        <div className="hidden items-center gap-7 text-sm font-semibold text-soft lg:flex">
          {links.map((link) => <Link key={link.href} href={link.href} className="transition hover:text-primary">{link.label}</Link>)}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          {me.data ? (
            <Link href={roleHomePath(me.data.user)}><Button size="sm">Dashboard <ArrowRight className="h-4 w-4" /></Button></Link>
          ) : (
            <>
              <Link href="/login"><Button variant="secondary" size="sm">Log in</Button></Link>
              <Link href="/register" className="hidden min-[400px]:block"><Button size="sm">Sign up</Button></Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 py-10 sm:px-6">
        <Brand />
        <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-soft">
          {links.map((link) => <Link key={link.href} href={link.href} className="transition hover:text-primary">{link.label}</Link>)}
          <Link href="/login" className="transition hover:text-primary">Log in</Link>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line px-4 py-5 text-sm text-soft sm:px-6">
        <p>A student semester project.</p>
        <div className="flex gap-6"><Link href="/privacy" className="transition hover:text-primary">Privacy</Link><Link href="/terms" className="transition hover:text-primary">Terms</Link></div>
      </div>
    </footer>
  );
}
