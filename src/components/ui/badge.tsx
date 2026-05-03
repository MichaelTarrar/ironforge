import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border border-lime-300/25 bg-lime-300/10 px-2 py-1 text-xs font-medium text-lime-200",
        className,
      )}
      {...props}
    />
  );
}
