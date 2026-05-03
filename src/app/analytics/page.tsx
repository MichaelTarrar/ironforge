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
  const metrics = (dashboard.data?.bodyMetrics ?? []).map((metric: any) => ({ label: new Date(metric.recordedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }), value: metric.weightKg }));
  return (
    <AppShell>
      <Badge>Performance intelligence</Badge>
      <h1 className="mt-3 text-4xl font-black">Analytics</h1>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Bodyweight</CardTitle></CardHeader><CardContent><TrendChart data={metrics} /></CardContent></Card>
        <Card><CardHeader><CardTitle>Training volume</CardTitle></CardHeader><CardContent><VolumeChart data={dashboard.data?.mesocycle?.volumes ?? []} /></CardContent></Card>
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
