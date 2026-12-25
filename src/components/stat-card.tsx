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
    <Card className="min-h-36 p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-soft">{label}</p>
            <p className="mt-3 text-3xl font-bold tracking-tight text-foreground">{value}</p>
            <p className="mt-1 text-sm text-soft">{detail}</p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-md bg-muted text-primary">
            <Icon className="h-5 w-5" />
          </span>
        </div>
      </Card>
  );
}
