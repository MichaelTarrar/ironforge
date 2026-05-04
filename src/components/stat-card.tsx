"use client";

import type { LucideIcon } from "lucide-react";
import { Card } from "./ui/card";

export function StatCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
}) {
  return (
    <Card className="gradient-border min-h-36 p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">{label}</p>
            <p className="mt-3 text-3xl font-black tracking-tight text-white">{value}</p>
            <p className="mt-1 text-sm text-zinc-400">{detail}</p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-md bg-cyan-300/10 text-cyan-200">
            <Icon className="h-5 w-5" />
          </span>
        </div>
      </Card>
  );
}
