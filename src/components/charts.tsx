"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
        <defs>
          <linearGradient id="ironArea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#bef264" stopOpacity={0.7} />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: "#9ca3af", fontSize: 12 }} />
        <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} />
        <Tooltip contentStyle={{ background: "#090b0d", border: "1px solid rgba(255,255,255,.12)", borderRadius: 8 }} />
        <Area dataKey={dataKey} stroke="#bef264" fill="url(#ironArea)" strokeWidth={2} />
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
        <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
        <XAxis dataKey={xKey} tick={{ fill: "#9ca3af", fontSize: 12 }} />
        <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} />
        <Tooltip contentStyle={{ background: "#090b0d", border: "1px solid rgba(255,255,255,.12)", borderRadius: 8 }} />
        <Bar dataKey={dataKey} fill="#22d3ee" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
    </div>
  );
}

export function MacroChart({ protein, carbs, fat }: { protein: number; carbs: number; fat: number }) {
  const mounted = useChartMount();
  const data = [
    { name: "Protein", value: protein, color: "#bef264" },
    { name: "Carbs", value: carbs, color: "#22d3ee" },
    { name: "Fat", value: fat, color: "#facc15" },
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
        <Tooltip contentStyle={{ background: "#090b0d", border: "1px solid rgba(255,255,255,.12)", borderRadius: 8 }} />
      </PieChart>
    </ResponsiveContainer>
    </div>
  );
}

function useChartMount() {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return mounted;
}
