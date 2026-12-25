"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, BarChart3, ClipboardCheck, Dumbbell, FileText, Home, LayoutDashboard, Menu, NotebookPen, Shield, Soup, UserCircle, Users, Utensils, X } from "lucide-react";
import * as React from "react";
import { appNavItems, visibleNavItems, type AccessSession } from "@/lib/access-control";
import { api } from "@/lib/client-api";
import { cn } from "@/lib/utils";
import { Brand } from "./brand";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "./ui/button";

const iconByHref = {
  "/dashboard": LayoutDashboard,
  "/nutrition": Soup,
  "/training": Dumbbell,
  "/training/assigned": ClipboardCheck,
  "/profile": UserCircle,
  "/profile/subscription": Activity,
  "/assigned-exercises": ClipboardCheck,
  "/assigned-diet": Utensils,
  "/analytics": BarChart3,
  "/coach": Users,
  "/coach/clients": Users,
  "/coach/diet-plans": Utensils,
  "/coach/workout-plans": ClipboardCheck,
  "/coach/reports": FileText,
  "/coach/notes": NotebookPen,
  "/coach/profile": UserCircle,
  "/admin": Shield,
  "/admin/users": Users,
  "/admin/roles": Shield,
  "/admin/permissions": Shield,
  "/admin/foods": Utensils,
  "/admin/exercises": Dumbbell,
  "/admin/subscriptions": Activity,
  "/admin/analytics": BarChart3,
  "/admin/schema": Activity,
  "/admin/profile": UserCircle,
  "/schema": Activity,
  "/": Home,
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [session, setSession] = React.useState<AccessSession | null>(null);

  React.useEffect(() => {
    let active = true;
    api<{ token?: string; user: AccessSession; permissions: string[] }>("/api/auth/me")
      .then((data) => {
        if (data.token) localStorage.setItem("ironforge_token", data.token);
        if (active) setSession({ ...data.user, permissions: data.permissions });
      })
      .catch(() => {
        if (active) setSession(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const nav = session ? visibleNavItems(session) : appNavItems.filter((item) => item.href === "/dashboard");
  // Highlight only the most specific match, so /training/assigned does not also light up /training.
  const activeHref = nav
    .filter((item) => pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    localStorage.removeItem("ironforge_token");
    router.push("/login");
  }

  const links = (
    <nav className="space-y-1">
      {nav.map((item) => (
        <NavLink key={item.href} item={item} active={item.href === activeHref} />
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-surface lg:hidden">
        <div className="flex h-16 items-center justify-between px-4">
          <Brand />
          <div className="flex items-center gap-1">
          <ThemeToggle />
          <Button variant="ghost" size="icon" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
          </div>
        </div>
        {menuOpen ? (
          <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line p-4" onClick={(event) => { if ((event.target as HTMLElement).closest("a")) setMenuOpen(false); }}>
            {links}
            <Button variant="secondary" className="mt-4 w-full" onClick={signOut}>Sign out</Button>
          </div>
        ) : null}
      </header>
      <aside className="fixed left-0 top-0 hidden h-screen w-60 flex-col border-r border-line bg-surface p-4 lg:flex">
        <div className="mb-6 flex items-center justify-between pl-1"><Brand /><ThemeToggle /></div>
        <div className="min-h-0 flex-1 overflow-y-auto">{links}</div>
        <Button variant="secondary" className="mt-4 w-full" onClick={signOut}>Sign out</Button>
      </aside>
      <main className="lg:pl-60">
        <div className="mx-auto min-h-screen w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>
    </div>
  );
}

function NavLink({
  item,
  active,
}: {
  item: { href: string; label: string };
  active: boolean;
}) {
  const Icon = iconByHref[item.href as keyof typeof iconByHref] ?? LayoutDashboard;
  return (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-soft transition hover:bg-muted hover:text-foreground",
        active && "bg-primary-soft text-primary hover:bg-primary-soft hover:text-primary",
      )}
    >
      <Icon className="h-4 w-4" />
      {item.label}
    </Link>
  );
}
