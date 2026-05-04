"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, BarChart3, ClipboardCheck, Dumbbell, FileText, Home, LayoutDashboard, NotebookPen, Shield, Soup, UserCircle, Users, Utensils } from "lucide-react";
import * as React from "react";
import { appNavItems, visibleNavItems, type AccessSession } from "@/lib/access-control";
import { api } from "@/lib/client-api";
import { cn } from "@/lib/utils";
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
  return (
    <div className="forge-bg min-h-screen">
      <aside className="fixed left-0 top-0 hidden h-screen w-64 border-r border-white/10 bg-black/35 p-5 backdrop-blur-xl lg:block">
        <Link href="/" className="mb-8 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-md bg-lime-300 font-black text-black">IF</span>
          <span>
            <span className="block text-sm font-bold uppercase tracking-[0.2em] text-lime-200">IronForge</span>
            <span className="text-xs text-zinc-500">AI Fitness OS</span>
          </span>
        </Link>
        <nav className="space-y-2">
          {nav.map((item) => (
            <NavLink key={item.href} item={item} active={pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`))} />
          ))}
        </nav>
        <Button
          variant="secondary"
          className="absolute bottom-5 left-5 right-5"
          onClick={async () => {
            await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
            localStorage.removeItem("ironforge_token");
            router.push("/login");
          }}
        >
          Sign out
        </Button>
      </aside>
      <main className="lg:pl-64">
        <div className="mx-auto min-h-screen w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">{children}</div>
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
        "flex items-center gap-3 rounded-md px-3 py-2 text-sm text-zinc-400 transition hover:bg-white/8 hover:text-white",
        active && "bg-white/10 text-white",
      )}
    >
      <Icon className="h-4 w-4" />
      {item.label}
    </Link>
  );
}
