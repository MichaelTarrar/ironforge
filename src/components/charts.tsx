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
        <YAxis tick={{ fill: "var(--soft)", fontSize: 12 }} />
        <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8 }} />
        <Area dataKey={dataKey} stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.12} strokeWidth={2} />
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
        <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8 }} />
        <Bar dataKey={dataKey} fill="var(--primary)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
    </div>
  );
}

export function MacroChart({ protein, carbs, fat }: { protein: number; carbs: number; fat: number }) {
  const mounted = useChartMount();
  const data = [
    { name: "Protein", value: protein, color: "var(--primary)" },
    { name: "Carbs", value: carbs, color: "var(--steel)" },
    { name: "Fat", value: fat, color: "var(--accent)" },
  ];
  if (!mounted) return <div className="h-[220px] w-full min-w-0" />;
  return (
    <div className="h-[220px] w-full min-w-0">
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" innerRadius={58} outerRadius={88} paddingAngle={4}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Legend />
        <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8 }} />
      </PieChart>
    </ResponsiveContainer>
    </div>
  );
}

const subscribeNever = () => () => {};

function useChartMount() {
  return React.useSyncExternalStore(subscribeNever, () => true, () => false);
}
