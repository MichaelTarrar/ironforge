"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function TrendChart({ data, dataKey = "value" }: { data: Record<string, unknown>[]; dataKey?: string }) {
  const mounted = useChartMount();
  const chartData = data.filter((item) => Number.isFinite(Number(item[dataKey])));
  if (!mounted) return <div className="h-[220px] w-full min-w-0" />;
  return (
    <div className="h-[220px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={chartData}>
        <CartesianGrid stroke="var(--line)" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: "var(--soft)", fontSize: 12 }} />
        <YAxis domain={[(low: number) => Math.floor(low - 2), (high: number) => Math.ceil(high + 2)]} tick={{ fill: "var(--soft)", fontSize: 12 }} />
        <Tooltip cursor={{ fill: "var(--muted)", stroke: "var(--line)" }} itemStyle={{ color: "var(--foreground)" }} contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8 }} />
        <Area dataKey={dataKey} stroke="var(--heat-orange)" fill="var(--heat-orange)" fillOpacity={0.14} strokeWidth={3} />
      </AreaChart>
    </ResponsiveContainer>
    </div>
  );
}

export function VolumeChart({ data, xKey = "muscleGroup", dataKey = "completedSets" }: { data: Record<string, unknown>[]; xKey?: string; dataKey?: string }) {
  const mounted = useChartMount();
  const chartData = data.filter((item) => Number.isFinite(Number(item[dataKey])));
  if (!mounted) return <div className="h-[220px] w-full min-w-0" />;
  return (
    <div className="h-[220px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
      <BarChart data={chartData}>
        <CartesianGrid stroke="var(--line)" vertical={false} />
        <XAxis dataKey={xKey} tick={{ fill: "var(--soft)", fontSize: 12 }} />
        <YAxis tick={{ fill: "var(--soft)", fontSize: 12 }} />
        <Tooltip cursor={{ fill: "var(--muted)", stroke: "var(--line)" }} itemStyle={{ color: "var(--foreground)" }} contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8 }} />
        <Bar maxBarSize={56} dataKey={dataKey} fill="var(--heat-orange)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
    </div>
  );
}

export function MacroChart({ protein, carbs, fat }: { protein: number; carbs: number; fat: number }) {
  const mounted = useChartMount();
  const data = [
    { name: "Protein", value: protein, color: "var(--heat-orange)" },
    { name: "Carbs", value: carbs, color: "var(--heat-yellow)" },
    { name: "Fat", value: fat, color: "var(--heat-red)" },
  ];
  if (!mounted) return <div className="h-[220px] w-full min-w-0" />;
  return (
    <div className="h-[220px] w-full min-w-0">
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie stroke="none" data={data} dataKey="value" innerRadius={58} outerRadius={88} paddingAngle={4}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Legend />
        <Tooltip cursor={{ fill: "var(--muted)", stroke: "var(--line)" }} itemStyle={{ color: "var(--foreground)" }} contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8 }} />
      </PieChart>
    </ResponsiveContainer>
    </div>
  );
}


const subscribeNever = () => () => {};

function useChartMount() {
  return React.useSyncExternalStore(subscribeNever, () => true, () => false);
}
