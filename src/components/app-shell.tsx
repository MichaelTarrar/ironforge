"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, BarChart3, Dumbbell, LayoutDashboard, Shield, Soup, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/nutrition", label: "Nutrition", icon: Soup },
  { href: "/training", label: "Training", icon: Dumbbell },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/coach", label: "Coach", icon: Users },
  { href: "/admin", label: "Admin", icon: Shield },
  { href: "/schema", label: "Schema", icon: Activity },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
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
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm text-zinc-400 transition hover:bg-white/8 hover:text-white",
                pathname.startsWith(item.href) && "bg-white/10 text-white",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>
        <Button
          variant="secondary"
          className="absolute bottom-5 left-5 right-5"
          onClick={() => {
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
