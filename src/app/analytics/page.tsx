"use client";

import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { TrendChart, VolumeChart } from "@/components/charts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { formatNumber } from "@/lib/utils";

export default function AnalyticsPage() {
  const dashboard = useQuery({ queryKey: ["dashboard"], queryFn: () => api<any>("/api/dashboard") });
  const records = useQuery({ queryKey: ["records"], queryFn: () => api<any>("/api/personal-records") });
  const trainingVolume = useQuery({ queryKey: ["training-volume"], queryFn: () => api<any>("/api/analytics/training-volume") });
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
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Exercise</TH><TH>Type</TH><TH>Value</TH><TH>Date</TH></TR></THead>
            <TBody>
              {(records.data?.records ?? dashboard.data?.records ?? []).map((record: any) => (
                <TR key={record.prId}><TD>{record.exercise.name}</TD><TD>{record.prType}</TD><TD>{formatNumber(record.value, 1)}</TD><TD>{new Date(record.achievedAt).toLocaleDateString()}</TD></TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>
      <Card className="mt-4">
        <CardHeader><CardTitle>Nutrition adherence</CardTitle></CardHeader>
        <CardContent className="text-sm text-zinc-400">
          Today: {formatNumber(dashboard.data?.nutrition?.totals?.calories)} kcal against {formatNumber(dashboard.data?.nutrition?.target?.caloriesTarget)} kcal target.
        </CardContent>
      </Card>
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
