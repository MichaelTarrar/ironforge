"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowLeft, Database, Dumbbell, Soup, UserPlus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/client-api";

export default function AdminAnalyticsPage() {
  const data = useQuery({ queryKey: ["admin-analytics"], queryFn: () => api<any>("/api/admin/analytics") });
  const analytics = data.data?.analytics ?? {};
  return (
    <AppShell>
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      <Badge>Platform analytics</Badge>
      <h1 className="mt-3 text-4xl font-black">Admin Analytics</h1>
      <p className="mt-2 text-sm text-zinc-400">Platform-level usage and content moderation metrics.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <StatCard label="New users" value={String(analytics.newUsers ?? 0)} detail="Last 30 days" icon={UserPlus} />
        <StatCard label="Workout sessions" value={String(analytics.workouts ?? 0)} detail="Last 30 days" icon={Dumbbell} />
        <StatCard label="Nutrition logs" value={String(analytics.nutritionLogs ?? 0)} detail="Last 30 days" icon={Soup} />
        <StatCard label="Completed diet days" value={String(analytics.completedDietDays ?? 0)} detail="Threshold validated" icon={Activity} />
        <StatCard label="Pending foods" value={String(analytics.pendingFoods ?? 0)} detail="Moderation queue" icon={Database} />
        <StatCard label="Premium templates" value={String(analytics.premiumTemplates ?? 0)} detail="Paid content" icon={Activity} />
      </div>
    </AppShell>
  );
}
