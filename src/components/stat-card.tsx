import type { LucideIcon } from "lucide-react";
import { Card } from "./ui/card";

export function StatCard({ label, value, detail, icon: Icon }: { label: string; value: string; detail: string; icon: LucideIcon }) {
  return (
    <Card className="min-h-36 overflow-hidden p-5">
      <p className="flex items-center gap-2 text-sm font-semibold text-soft"><Icon className="h-4 w-4 text-primary" />{label}</p>
      <p className="stat-number mt-4 text-4xl text-foreground">{value}</p>
      <p className="mt-2 text-sm text-soft">{detail}</p>
    </Card>
  );
}
