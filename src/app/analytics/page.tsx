"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { TrendChart, VolumeChart } from "@/components/charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { api } from "@/lib/client-api";
import { formatNumber } from "@/lib/utils";

export default function AnalyticsPage() {
  const [selectedRecord, setSelectedRecord] = React.useState<any>(null);
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<any>("/api/auth/me") });
  const dashboard = useQuery({ queryKey: ["dashboard"], queryFn: () => api<any>("/api/dashboard"), enabled: !(me.data?.user?.roles ?? []).includes("coach") && !(me.data?.user?.roles ?? []).includes("admin") });
  const records = useQuery({ queryKey: ["records"], queryFn: () => api<any>("/api/personal-records"), enabled: !(me.data?.user?.roles ?? []).includes("coach") && !(me.data?.user?.roles ?? []).includes("admin") });
  const trainingVolume = useQuery({ queryKey: ["training-volume"], queryFn: () => api<any>("/api/analytics/training-volume"), enabled: !(me.data?.user?.roles ?? []).includes("coach") && !(me.data?.user?.roles ?? []).includes("admin") });
  const roles = me.data?.user?.roles ?? [];
  const isManagement = roles.includes("coach") || roles.includes("admin");

  if (isManagement) {
    return (
      <AppShell>
        <Badge>Manager analytics</Badge>
        <h1 className="mt-3 text-4xl font-black">Analytics</h1>
        <p className="mt-3 text-sm text-zinc-300">Personal analytics are disabled for coach/admin accounts in Option B. Use client dashboards and reports for management analytics.</p>
        <Link href={roles.includes("admin") ? "/admin" : "/coach"}><Button className="mt-4">Go to workspace</Button></Link>
      </AppShell>
    );
  }

  const allRecords = (records.data?.records ?? dashboard.data?.records ?? [])
    .slice()
    .sort((left: any, right: any) => new Date(right.achievedAt).getTime() - new Date(left.achievedAt).getTime());
  const prTrend = allRecords
    .slice()
    .reverse()
    .map((record: any, index: number) => ({ label: new Date(record.achievedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }), value: Number(record.value), count: index + 1 }));
  const metrics = (dashboard.data?.bodyMetrics ?? []).map((metric: any) => ({ label: new Date(metric.recordedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }), value: metric.weightKg }));
  const totals = trainingVolume.data?.totals ?? {};

  return (
    <AppShell>
      <Badge>Performance intelligence</Badge>
      <h1 className="mt-3 text-4xl font-black">Analytics</h1>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Bodyweight</CardTitle></CardHeader><CardContent>{metrics.length ? <TrendChart data={metrics} /> : <p className="text-sm text-zinc-400">No body metrics yet.</p>}</CardContent></Card>
        <Card><CardHeader><CardTitle>Strength training volume</CardTitle></CardHeader><CardContent>{trainingVolume.data?.weeklyVolume?.length ? <VolumeChart data={trainingVolume.data.weeklyVolume} xKey="label" dataKey="totalVolumeKg" /> : <p className="text-sm text-zinc-400">No workout volume yet. Log a workout to see trends.</p>}</CardContent></Card>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Metric label="Weekly volume" value={`${formatNumber(totals.totalVolumeKg)} kg`} />
        <Metric label="Total sets" value={formatNumber(totals.totalSets)} />
        <Metric label="Total reps" value={formatNumber(totals.totalReps)} />
        <Metric label="Cardio duration" value={`${formatNumber(totals.cardioDurationMinutes)} min`} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Volume by muscle group</CardTitle></CardHeader><CardContent>{trainingVolume.data?.muscleGroupBreakdown?.length ? <VolumeChart data={trainingVolume.data.muscleGroupBreakdown} xKey="muscleGroup" dataKey="totalVolumeKg" /> : <p className="text-sm text-zinc-400">No muscle-group volume yet.</p>}</CardContent></Card>
        <Card><CardHeader><CardTitle>Cardio distance trend</CardTitle></CardHeader><CardContent>{trainingVolume.data?.weeklyVolume?.some((row: any) => row.cardioDistanceKm > 0) ? <VolumeChart data={trainingVolume.data.weeklyVolume} xKey="label" dataKey="cardioDistanceKm" /> : <p className="text-sm text-zinc-400">No cardio distance logged yet.</p>}</CardContent></Card>
      </div>
      <Card className="mt-4">
        <CardHeader><CardTitle>Personal records</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {prTrend.length ? <VolumeChart data={prTrend} xKey="label" dataKey="value" /> : null}
          <div className="grid gap-3 md:grid-cols-2">
            {allRecords.slice(0, 6).map((record: any) => (
              <div key={record.prId} className="rounded-md border border-white/10 bg-white/5 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-white">{record.exercise.name}</p>
                  <Badge>{record.prType}</Badge>
                </div>
                <p className="mt-2 text-2xl font-black text-lime-200">{formatNumber(record.value, 1)}</p>
                <p className="text-xs text-zinc-400">{new Date(record.achievedAt).toLocaleString()}</p>
                <Button className="mt-3" size="sm" variant="secondary" onClick={() => setSelectedRecord(record)}>View Details</Button>
              </div>
            ))}
          </div>
          {!allRecords.length ? <p className="text-sm text-zinc-400">No personal records yet. Finish more sessions to build this feed.</p> : null}
        </CardContent>
      </Card>
      <Card className="mt-4">
        <CardHeader><CardTitle>Nutrition adherence</CardTitle></CardHeader>
        <CardContent className="text-sm text-zinc-400">
          Today: {formatNumber(dashboard.data?.nutrition?.totals?.calories)} kcal against {formatNumber(dashboard.data?.nutrition?.target?.caloriesTarget)} kcal target.
        </CardContent>
      </Card>
      <Dialog open={Boolean(selectedRecord)} onOpenChange={(open) => !open && setSelectedRecord(null)} title="PR Details">
        {selectedRecord ? (
          <div className="space-y-3 text-sm text-zinc-300">
            <p><span className="text-zinc-500">Exercise:</span> {selectedRecord.exercise.name}</p>
            <p><span className="text-zinc-500">Type:</span> {selectedRecord.prType}</p>
            <p><span className="text-zinc-500">Value:</span> {formatNumber(selectedRecord.value, 1)}</p>
            <p><span className="text-zinc-500">Achieved:</span> {new Date(selectedRecord.achievedAt).toLocaleString()}</p>
          </div>
        ) : null}
      </Dialog>
    </AppShell>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs uppercase text-zinc-500">{label}</p>
      <p className="mt-2 text-2xl font-black text-white">{value}</p>
    </Card>
  );
}
