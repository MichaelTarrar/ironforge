"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Utensils } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/client-api";
import { formatNumber, todayIso } from "@/lib/utils";

export default function AssignedDietPage() {
  const queryClient = useQueryClient();
  const plan = useQuery({ queryKey: ["assigned-plan", todayIso()], queryFn: () => api<any>(`/api/nutrition/assigned-plan?date=${todayIso()}`) });
  const complete = useMutation({
    mutationFn: () => api("/api/nutrition/assigned-plan/complete", { method: "POST", body: JSON.stringify({ date: todayIso() }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["assigned-plan"] }),
  });
  const assigned = plan.data;
  const current = assigned?.plan;
  const calorieRequired = current ? current.caloriesTarget * (current.completionThresholdPct / 100) : 0;
  const proteinRequired = current ? current.proteinGTarget * (current.completionThresholdPct / 100) : 0;

  return (
    <AppShell>
      <Badge>Coach-assigned diet</Badge>
      <h1 className="mt-3 text-4xl font-black">Assigned Diet</h1>
      {!current ? (
        <Card className="mt-6">
          <CardHeader><CardTitle>No active assigned plan</CardTitle></CardHeader>
          <CardContent>
            <p className="text-zinc-400">Your coach has not assigned an active diet plan for today.</p>
            <Link href="/nutrition"><Button className="mt-4">Go to Nutrition</Button></Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="mt-6">
          <CardHeader><CardTitle><Utensils className="mr-2 inline h-5 w-5 text-lime-200" />{current.title}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-zinc-400">Complete this plan by logging meals in Nutrition. The completion button unlocks only after your logged totals meet the coach threshold.</p>
            <Progress value={(assigned.totals.calories / calorieRequired) * 100} />
            <p className="text-sm text-zinc-300">{formatNumber(assigned.totals.calories)} / {formatNumber(calorieRequired)} required calories</p>
            <p className="text-sm text-zinc-300">{formatNumber(assigned.totals.protein, 1)}g / {formatNumber(proteinRequired, 1)}g required protein</p>
            {complete.error ? <p className="rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{(complete.error as Error).message}</p> : null}
            {assigned.completion?.markedComplete ? <Badge>Completed today</Badge> : <Button disabled={!assigned.canComplete || complete.isPending} onClick={() => complete.mutate()}><CheckCircle2 className="h-4 w-4" /> Mark day complete</Button>}
            <Link href="/nutrition" className="block text-sm font-semibold text-lime-200">Log more food</Link>
          </CardContent>
        </Card>
      )}
    </AppShell>
  );
}
