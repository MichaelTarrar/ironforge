"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BarChart3, ClipboardCheck, Dumbbell, FileText, Home, LayoutDashboard, LogOut, Menu, NotebookPen, Shield, Soup, UserCircle, Users, Utensils, X } from "lucide-react";
import * as React from "react";
import { appNavItems, primaryRole, visibleNavItems } from "@/lib/access-control";
import { useMe, useSignOut } from "@/lib/session";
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

const roleLabels: Record<string, string> = { admin: "Admin", coach: "Coach", premium_user: "Premium athlete", free_user: "Free athlete" };

/** The sections that get a tab on phones. The rest stay in the menu. */
const tabLabels: Record<string, string> = {
  "/dashboard": "Today",
  "/nutrition": "Food",
  "/training": "Training",
  "/analytics": "Progress",
  "/coach": "Home",
  "/coach/clients": "Clients",
  "/coach/diet-plans": "Diets",
  "/coach/workout-plans": "Workouts",
  "/admin": "Home",
  "/admin/users": "Users",
  "/admin/foods": "Foods",
  "/admin/subscriptions": "Plans",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const me = useMe();
  const signOut = useSignOut();
  const [menuOpen, setMenuOpen] = React.useState(false);

  const user = me.data?.user;
  const nav = me.data ? visibleNavItems({ ...me.data.user, permissions: me.data.permissions }) : appNavItems.filter((item) => item.href === "/dashboard");
  // Highlight only the most specific match, so /training/assigned does not also light up /training.
  const activeHref = nav
    .filter((item) => pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const activeLabel = nav.find((item) => item.href === activeHref)?.label;
  React.useEffect(() => {
    document.title = activeLabel ? `${activeLabel} | Iron Design` : "Iron Design";
  }, [activeLabel]);

  const menu = (
    <>
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto">
        {nav.map((item) => {
          const Icon = iconByHref[item.href as keyof typeof iconByHref] ?? LayoutDashboard;
          const active = item.href === activeHref;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-[4px] px-3 py-2.5 text-[15px] font-semibold text-soft transition hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary",
                active && "bg-primary-soft text-primary hover:text-primary",
              )}
            >
              <Icon className="h-[18px] w-[18px]" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-4 flex items-center gap-3 border-t border-line pt-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[4px] border border-primary/50 bg-primary-soft font-display text-lg text-primary">{user?.displayName?.[0]?.toUpperCase() ?? ""}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{user?.displayName}</p>
          <p className="truncate text-xs text-soft">{user ? roleLabels[primaryRole(user.roles)] ?? "Member" : ""}</p>
        </div>
        <Button variant="ghost" size="icon" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut className="h-4 w-4" /></Button>
      </div>
    </>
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
        {menuOpen ? <div className="absolute inset-x-0 top-full flex h-[calc(100dvh-4rem)] flex-col bg-surface p-4">{menu}</div> : null}
      </header>
      <aside className="fixed left-0 top-0 hidden h-screen w-64 flex-col border-r border-line bg-surface p-4 lg:flex">
        <div className="mb-6 flex items-center justify-between pl-1"><Brand /><ThemeToggle /></div>
        {menu}
      </aside>
      <nav aria-label="Main sections" className="fixed inset-x-0 bottom-0 z-20 grid auto-cols-fr grid-flow-col border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {nav.filter((item) => item.href in tabLabels).map((item) => {
          const Icon = iconByHref[item.href as keyof typeof iconByHref] ?? LayoutDashboard;
          const active = item.href === activeHref;
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={cn("flex h-16 flex-col items-center justify-center gap-1 border-t-2 border-transparent text-xs font-semibold text-soft", active && "border-heat-orange text-primary")}>
              <Icon className="h-5 w-5" />
              {tabLabels[item.href]}
            </Link>
          );
        })}
      </nav>
      <main className="pb-16 lg:pb-0 lg:pl-64">
        <div className="mx-auto min-h-screen w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-10">{children}</div>
      </main>
    </div>
  );
}
