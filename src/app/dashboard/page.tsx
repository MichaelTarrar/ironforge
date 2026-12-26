"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowDown, ArrowUp, Dumbbell, Equal, Plus, Scale, Trophy } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { MacroChart, TrendChart, VolumeChart } from "@/components/charts";
import { Gauge } from "@/components/gauge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/client-api";
import { cn, formatNumber } from "@/lib/utils";

const shortDate = (value: string) => new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const changeIcons: Record<string, typeof Equal> = { load_increase: ArrowUp, load_reduction: ArrowDown, set_increase: ArrowUp, set_reduction: ArrowDown };
const changeLabels: Record<string, string> = { load_increase: "Go heavier", load_reduction: "Back off", maintain: "Hold", set_reduction: "Do one set less", set_increase: "Add a set" };

const darkLink = "inline-flex h-10 items-center gap-2 rounded-[4px] bg-on-heat px-4 text-sm font-bold text-[#f3f1ed] transition hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-heat";

export default function DashboardPage() {
  const { data, error } = useQuery({ queryKey: ["dashboard"], queryFn: () => api<any>("/api/dashboard") });
  const assigned = useQuery({ queryKey: ["assigned-training"], queryFn: () => api<any>("/api/training/assigned") });

  if (!data) {
    return (
      <AppShell>
        <h1 className="text-4xl tracking-wide sm:text-6xl">Today</h1>
        {error ? <Card className="mt-6 p-5 text-danger">{error.message}</Card> : <Skeleton />}
      </AppShell>
    );
  }

  const { totals, target } = data.nutrition;
  const plans = assigned.data?.plans ?? [];
  const weights = data.bodyMetrics.map((metric: any) => ({ label: shortDate(metric.recordedAt), value: metric.weightKg }));
  const meso = data.mesocycle;
  const macros = [
    ["Protein", totals.protein, target?.proteinGTarget],
    ["Carbs", totals.carbs, target?.carbsGTarget],
    ["Fat", totals.fat, target?.fatGTarget],
  ] as const;

  return (
    <AppShell>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="font-semibold text-primary">{data.user.displayName}</p>
          <h1 className="mt-1 text-6xl leading-none sm:text-8xl">Today</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/training/new"><Button><Dumbbell className="h-4 w-4" /> Start a workout</Button></Link>
          <Link href="/nutrition"><Button variant="secondary"><Plus className="h-4 w-4" /> Log a meal</Button></Link>
          <Link href="/profile"><Button variant="secondary"><Scale className="h-4 w-4" /> Add weight</Button></Link>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <Card className="grid gap-8 p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8">
          <Gauge percent={target ? (totals.calories / target.caloriesTarget) * 100 : 0} value={formatNumber(totals.calories)} unit={target ? `of ${formatNumber(target.caloriesTarget)} kcal` : "kcal"} size={210} />
          <div className="space-y-6">
            {macros.map(([label, value, goal]) => (
              <div key={label}>
                <div className="mb-2 flex items-baseline justify-between"><span className="font-semibold">{label}</span><span className="text-soft"><b className="stat-number mr-1 text-2xl text-foreground">{formatNumber(value)}</b>{goal ? `of ${formatNumber(goal)} g` : "g"}</span></div>
                <Progress value={goal ? (value / goal) * 100 : 0} />
              </div>
            ))}
            {!totals.calories ? <p className="text-soft">No meals logged yet today. <Link href="/nutrition" className="font-semibold text-primary hover:text-primary-hover">Log your first</Link></p> : null}
          </div>
        </Card>

        <div className="flex flex-col rounded-lg bg-heat-orange p-6 text-on-heat sm:p-8">
          <p className="font-semibold">Current program</p>
          {meso ? (
            <>
              <h2 className="mt-2 text-4xl leading-[1.05]">{meso.template.name}</h2>
              <div className="mt-6 flex items-end gap-1.5" role="img" aria-label={`Week ${meso.currentWeek} of ${meso.totalWeeks}`}>
                {Array.from({ length: meso.totalWeeks }, (_, index) => (
                  <span key={index} className={cn("flex-1 rounded-[3px] bg-on-heat/20", index < meso.currentWeek && "bg-on-heat")} style={{ height: 22 + index * 9 }} />
                ))}
              </div>
              <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                <p><span className="stat-number text-4xl">Week {meso.currentWeek}</span> <span className="font-semibold">of {meso.totalWeeks}</span></p>
                <Link href="/training" className={darkLink}>Open training <ArrowRight className="h-4 w-4" /></Link>
              </div>
            </>
          ) : (
            <>
              <h2 className="mt-2 text-3xl tracking-wide">None running</h2>
              <p className="mt-3 font-medium">Start a program and your weekly progress shows up here.</p>
              <Link href="/training" className={cn(darkLink, "mt-6 self-start")}>Choose a program</Link>
            </>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Section title="From your coach" href="/training/assigned" link="All assigned">
          <div className="divide-y divide-line">
            {plans.slice(0, 3).map((plan: any) => (
              <Link key={plan.planId} href={`/training/assigned/${plan.planId}`} className="group flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <span><span className="block text-lg font-bold group-hover:text-primary">{plan.title}</span><span className="text-sm text-soft">{plan.dueDate ? `Due ${shortDate(plan.dueDate)}` : "No due date"}</span></span>
                <Badge>{plan.status.replace("_", " ")}</Badge>
              </Link>
            ))}
          </div>
          {assigned.isLoading ? <Empty>Loading...</Empty> : !plans.length ? <Empty>Nothing assigned right now.</Empty> : null}
        </Section>

        <Section title="Your next weights" href="/training" link="Training">
          <div className="divide-y divide-line">
            {data.adjustments.slice(0, 3).map((item: any) => {
              const Icon = changeIcons[item.adjustmentType] ?? Equal;
              return (
                <div key={item.adjustmentId} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[4px] bg-primary-soft text-primary"><Icon className="h-5 w-5" strokeWidth={3} /></span>
                  <div><p className="text-lg font-bold">{item.exercise?.name ?? "Session"}: <span className="text-primary">{changeLabels[item.adjustmentType] ?? item.adjustmentType.replaceAll("_", " ")}</span></p><p className="mt-0.5 text-sm leading-6 text-soft">{item.reason}</p></div>
                </div>
              );
            })}
          </div>
          {!data.adjustments.length ? <Empty>Finish a workout to get suggestions.</Empty> : null}
        </Section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Section title="Bodyweight" href="/analytics" link="Analytics">{weights.length ? <TrendChart data={weights} /> : <Empty>Add your weight to start the chart.</Empty>}</Section>
        <Section title="Macro split">{totals.calories ? <MacroChart protein={totals.protein} carbs={totals.carbs} fat={totals.fat} /> : <Empty>Log a meal to see today&apos;s split.</Empty>}</Section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Section title="Sets by muscle">{meso?.volumes.length ? <VolumeChart data={meso.volumes} /> : <Empty>Complete program workouts to fill this in.</Empty>}</Section>
        <Section title="Records" href="/analytics" link="All records">
          <div className="grid gap-x-8 sm:grid-cols-2">
            {data.records.slice(0, 6).map((record: any) => (
              <div key={record.prId} className="flex items-center justify-between gap-3 border-b border-line py-3">
                <span className="flex min-w-0 items-center gap-2 font-semibold"><Trophy className="h-4 w-4 shrink-0 text-accent" /><span className="truncate">{record.exercise.name}</span></span>
                <span className="stat-number text-xl">{formatNumber(record.value)}<span className="ml-0.5 text-sm text-soft">kg</span></span>
              </div>
            ))}
          </div>
          {!data.records.length ? <Empty>Your best lifts will show here.</Empty> : null}
        </Section>
      </div>

      <Card className="mt-5 flex flex-wrap items-center justify-between gap-5 p-6">
        <p><span className="font-display text-xl uppercase tracking-wide">{data.subscription?.plan?.name ?? "Free plan"}</span> <span className="ml-2 text-soft">{data.subscription?.currentPeriodEnd ? `runs until ${new Date(data.subscription.currentPeriodEnd).toLocaleDateString()}` : "has no end date"}</span></p>
        <Link href="/profile/subscription"><Button variant="secondary">Manage plan</Button></Link>
      </Card>
    </AppShell>
  );
}

function Section({ title, href, link, children }: { title: string; href?: string; link?: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-2xl">{title}</CardTitle>
        {href ? <Link href={href} className="text-sm font-semibold text-primary hover:text-primary-hover">{link}</Link> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-soft">{children}</p>;
}

function Skeleton() {
  return (
    <div role="status" aria-label="Loading your dashboard" className="mt-7 space-y-5 motion-safe:animate-pulse">
      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]"><div className="h-72 rounded-lg bg-muted" /><div className="h-72 rounded-lg bg-muted" /></div>
      <div className="grid gap-5 lg:grid-cols-2"><div className="h-48 rounded-lg bg-muted" /><div className="h-48 rounded-lg bg-muted" /></div>
    </div>
  );
}
