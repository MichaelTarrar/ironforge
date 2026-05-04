"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Pencil, XCircle } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { formatNumber } from "@/lib/utils";

export default function CoachDietPlanDetailPage() {
  const params = useParams<{ planId: string }>();
  const queryClient = useQueryClient();
  const detail = useQuery({ queryKey: ["coach-diet-plan", params.planId], queryFn: () => api<any>(`/api/coach/diet-plans/${params.planId}`) });
  const archive = useMutation({
    mutationFn: () => api(`/api/coach/diet-plans/${params.planId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["coach-diet-plan", params.planId] }),
  });
  const plan = detail.data?.plan;
  return (
    <AppShell>
      <Link href="/coach/diet-plans" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Diet Plans</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge>Diet plan</Badge>
          <h1 className="mt-3 text-4xl font-black">{plan?.title ?? "Diet plan"}</h1>
          <p className="mt-2 text-sm text-zinc-400">{plan?.client?.displayName} - {plan?.durationLabel}</p>
        </div>
        {plan ? <div className="flex gap-2"><Link href={`/coach/diet-plans/${plan.planId}/edit`}><Button variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link><Button variant="danger" disabled={archive.isPending} onClick={() => confirm("Archive this diet plan?") && archive.mutate()}><XCircle className="h-4 w-4" /> Archive</Button></div> : null}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-4">
        <Info label="Calories" value={`${formatNumber(plan?.caloriesTarget)} kcal`} />
        <Info label="Protein" value={`${formatNumber(plan?.proteinGTarget)} g`} />
        <Info label="Threshold" value={`${formatNumber(plan?.completionThresholdPct)}%`} />
        <Info label="Status" value={plan?.status ?? ""} />
      </div>
      <Card className="mt-4">
        <CardHeader><CardTitle>Daily completion</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Date</TH><TH>Calories</TH><TH>Protein</TH><TH>Carbs</TH><TH>Fat</TH><TH>Complete</TH></TR></THead>
            <TBody>{(plan?.completions ?? []).map((item: any) => <TR key={item.completionId}><TD>{new Date(item.logDate).toLocaleDateString()}</TD><TD>{formatNumber(item.caloriesLogged)}</TD><TD>{formatNumber(item.proteinLogged, 1)}</TD><TD>{formatNumber(item.carbsLogged, 1)}</TD><TD>{formatNumber(item.fatLogged, 1)}</TD><TD>{item.markedComplete ? "yes" : "no"}</TD></TR>)}</TBody>
          </Table>
        </CardContent>
      </Card>
      <Card className="mt-4">
        <CardHeader><CardTitle>Foods logged by client</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Date</TH><TH>Meal</TH><TH>Food</TH><TH>Quantity</TH><TH>Calories</TH><TH>Protein</TH></TR></THead>
            <TBody>{(detail.data?.logs ?? []).map((log: any) => <TR key={log.logId}><TD>{new Date(log.logDate).toLocaleDateString()}</TD><TD>{log.mealSlot}</TD><TD>{log.food?.name}</TD><TD>{log.quantityG}g</TD><TD>{formatNumber(log.caloriesLogged)}</TD><TD>{formatNumber(log.proteinLogged, 1)}g</TD></TR>)}</TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <Card className="p-4"><p className="text-xs uppercase text-zinc-500">{label}</p><p className="mt-2 font-semibold text-white">{value || "Not set"}</p></Card>;
}
