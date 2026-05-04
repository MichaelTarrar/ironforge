"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Flame, Gauge, Trophy, Utensils } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { MacroChart, TrendChart, VolumeChart } from "@/components/charts";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/client-api";
import { formatNumber } from "@/lib/utils";

export default function DashboardPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ["dashboard"], queryFn: () => api<any>("/api/dashboard") });
  const totals = data?.nutrition?.totals ?? {};
  const target = data?.nutrition?.target;
  const weightData = (data?.bodyMetrics ?? []).map((metric: any) => ({ label: new Date(metric.recordedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }), value: metric.weightKg }));
  const volumes = data?.mesocycle?.volumes ?? [];

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge>Live training ops</Badge>
          <h1 className="mt-3 text-4xl font-black tracking-tight">Dashboard</h1>
          <p className="mt-2 text-zinc-400">Welcome back, {data?.user?.displayName ?? "athlete"}.</p>
        </div>
        <Link href="/profile"><Button variant="secondary">Add Weight Entry</Button></Link>
      </div>
      {isLoading ? <p className="text-zinc-400">Loading command center...</p> : null}
      {error ? <Card className="p-5 text-red-200">{(error as Error).message}</Card> : null}
      {data ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Calories" value={formatNumber(totals.calories)} detail={`${formatNumber(target?.caloriesTarget)} target`} icon={Flame} />
            <StatCard label="Protein" value={`${formatNumber(totals.protein)}g`} detail={`${formatNumber(target?.proteinGTarget)}g target`} icon={Utensils} />
            <StatCard label="Active meso" value={data.mesocycle?.template?.name ? `W${data.mesocycle.currentWeek}` : "None"} detail={data.mesocycle?.template?.name ?? "Start a template"} icon={Gauge} />
            <StatCard label="PRs" value={`${data.records?.length ?? 0}`} detail="tracked estimated 1RM records" icon={Trophy} />
          </div>

          <Card>
            <CardHeader><CardTitle>Plan details</CardTitle></CardHeader>
            <CardContent className="grid gap-3 text-sm text-zinc-300 md:grid-cols-4">
              <ReadOnly label="Current plan" value={data.subscription?.plan?.name ?? (data.user.subscriptionStatus === "free" ? "Free plan" : data.user.subscriptionStatus)} />
              <ReadOnly label="Status" value={data.subscription?.status ?? data.user.subscriptionStatus ?? "free"} />
              <ReadOnly label="Start date" value={data.subscription?.startedAt ? new Date(data.subscription.startedAt).toLocaleDateString() : "Not available"} />
              <ReadOnly label="Expiry date" value={data.subscription?.currentPeriodEnd ? new Date(data.subscription.currentPeriodEnd).toLocaleDateString() : "No expiry set"} />
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <Card>
              <CardHeader><CardTitle>Bodyweight trend</CardTitle></CardHeader>
              <CardContent>{weightData.length ? <TrendChart data={weightData} /> : <p className="text-sm text-zinc-400">No body metrics logged yet.</p>}</CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Macro split</CardTitle></CardHeader>
              <CardContent><MacroChart protein={totals.protein ?? 0} carbs={totals.carbs ?? 0} fat={totals.fat ?? 0} /></CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Weekly muscle volume</CardTitle></CardHeader>
              <CardContent>{volumes.length ? <VolumeChart data={volumes} /> : <p className="text-sm text-zinc-400">Complete workouts to build volume history.</p>}</CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Adaptive recommendations</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {(data.adjustments ?? []).slice(0, 4).map((item: any) => (
                  <div key={item.adjustmentId} className="rounded-md border border-white/10 bg-white/5 p-3">
                    <div className="flex justify-between gap-3">
                      <p className="font-semibold text-white">{item.exercise?.name ?? "Session"}</p>
                      <Badge>{item.adjustmentType}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-zinc-400">{item.reason}</p>
                  </div>
                ))}
                {!data.adjustments?.length ? <p className="text-sm text-zinc-400">No recommendations yet.</p> : null}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Nutrition adherence</CardTitle></CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-4">
              {[
                ["Calories", totals.calories, target?.caloriesTarget],
                ["Protein", totals.protein, target?.proteinGTarget],
                ["Carbs", totals.carbs, target?.carbsGTarget],
                ["Fat", totals.fat, target?.fatGTarget],
              ].map(([label, value, goal]) => (
                <div key={String(label)}>
                  <div className="mb-2 flex justify-between text-sm"><span>{String(label)}</span><span className="text-zinc-400">{formatNumber(Number(value))}/{formatNumber(Number(goal))}</span></div>
                  <Progress value={goal ? (Number(value) / Number(goal)) * 100 : 0} />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </AppShell>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase text-zinc-500">{label}</p>
      <p className="mt-1 font-semibold text-white">{value || "Not set"}</p>
    </div>
  );
}
