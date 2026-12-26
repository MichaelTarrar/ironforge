"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function Tabs({
  tabs,
  value,
  onChange,
}: {
  tabs: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="inline-flex rounded-md border border-line bg-muted p-1">
      {tabs.map((tab) => (
        <button
          key={tab}
          onClick={() => onChange(tab)}
          className={cn(
            "rounded px-3 py-1.5 text-sm font-medium text-soft transition",
            value === tab && "bg-heat-orange text-on-heat",
          )}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}
