"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, Pencil, Plus, Save } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { formatNumber, todayIso } from "@/lib/utils";

const blankDietPlan = {
  clientUserId: "",
  title: "",
  startDate: todayIso(),
  endDate: "",
  caloriesTarget: 2500,
  proteinGTarget: 180,
  carbsGTarget: "",
  fatGTarget: "",
  completionThresholdPct: 90,
  notes: "",
  durationLabel: "1 month",
};

export default function CoachDietPlansPage() {
  const queryClient = useQueryClient();
  const [openAssign, setOpenAssign] = React.useState(false);
  const [selectedPlan, setSelectedPlan] = React.useState<any>(null);
  const [dietForm, setDietForm] = React.useState(blankDietPlan);
  const plans = useQuery({ queryKey: ["coach-diet-plans"], queryFn: () => api<any>("/api/coach/diet-plans") });
  const clients = useQuery({ queryKey: ["coach-clients"], queryFn: () => api<any>("/api/coach/clients") });
  const createDietPlan = useMutation({
    mutationFn: () => api("/api/coach/diet-plans", {
      method: "POST",
      body: JSON.stringify({
        ...dietForm,
        caloriesTarget: Number(dietForm.caloriesTarget),
        proteinGTarget: Number(dietForm.proteinGTarget),
        carbsGTarget: dietForm.carbsGTarget === "" ? undefined : Number(dietForm.carbsGTarget),
        fatGTarget: dietForm.fatGTarget === "" ? undefined : Number(dietForm.fatGTarget),
        completionThresholdPct: Number(dietForm.completionThresholdPct),
      }),
    }),
    onSuccess: () => {
      setOpenAssign(false);
      setDietForm(blankDietPlan);
      queryClient.invalidateQueries({ queryKey: ["coach-diet-plans"] });
      queryClient.invalidateQueries({ queryKey: ["coach-clients"] });
    },
  });

  return (
    <AppShell>
      <Link href="/coach" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Coach Dashboard</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge>Diet plans</Badge>
          <h1 className="mt-3 text-4xl font-black">Diet Plans</h1>
          <p className="mt-2 text-sm text-zinc-400">Review active client nutrition assignments, daily completion, and logged foods.</p>
        </div>
        <Button onClick={() => { setDietForm((current) => ({ ...current, clientUserId: clients.data?.clients?.[0]?.client?.userId ?? "" })); setOpenAssign(true); }}><Plus className="h-4 w-4" /> Assign Diet Plan</Button>
      </div>
      <Card className="mt-6">
        <CardHeader><CardTitle>Assigned plans</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Client</TH><TH>Plan</TH><TH>Targets</TH><TH>Date range</TH><TH>Status</TH><TH>Completions</TH><TH>Actions</TH></TR></THead>
            <TBody>
              {(plans.data?.plans ?? []).map((plan: any) => (
                <TR key={plan.planId}>
                  <TD>{plan.client?.displayName}</TD>
                  <TD>{plan.title}</TD>
                  <TD>{formatNumber(plan.caloriesTarget)} kcal / {formatNumber(plan.proteinGTarget)}g protein</TD>
                  <TD>{new Date(plan.startDate).toLocaleDateString()} to {new Date(plan.endDate).toLocaleDateString()}</TD>
                  <TD><Badge>{plan.status}</Badge></TD>
                  <TD>{plan.completions?.filter((item: any) => item.markedComplete).length ?? 0}</TD>
                  <TD><div className="flex flex-wrap gap-2"><Button size="sm" variant="secondary" onClick={() => setSelectedPlan(plan)}><Eye className="h-4 w-4" /> View Details</Button><Link href={`/coach/diet-plans/${plan.planId}`}><Button size="sm" variant="secondary">Open</Button></Link><Link href={`/coach/diet-plans/${plan.planId}/edit`}><Button size="sm" variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link></div></TD>
                </TR>
              ))}
              {plans.isLoading ? <TR><TD colSpan={7}>Loading diet plans...</TD></TR> : null}
              {!plans.isLoading && !(plans.data?.plans ?? []).length ? <TR><TD colSpan={7}>No diet plans assigned yet.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={openAssign} onOpenChange={setOpenAssign} title="Assign coach diet plan">
        <div className="space-y-4">
          <label className="block text-sm font-medium text-zinc-300">Client <span className="text-xs text-lime-200">Required</span>
            <select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm" value={dietForm.clientUserId} onChange={(event) => setDietForm({ ...dietForm, clientUserId: event.target.value })}>
              <option value="">Select client</option>
              {(clients.data?.clients ?? []).filter((relationship: any) => relationship.accessNutrition && relationship.clientConsent).map((relationship: any) => <option key={relationship.client.userId} value={relationship.client.userId}>{relationship.client.displayName} - {relationship.client.email}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-zinc-300">Plan title <span className="text-xs text-lime-200">Required</span>
            <Input className="mt-2" value={dietForm.title} onChange={(event) => setDietForm({ ...dietForm, title: event.target.value })} placeholder="Lean gain training-day plan" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-zinc-300">Start date <span className="text-xs text-lime-200">Required</span><Input className="mt-2" type="date" value={dietForm.startDate} onChange={(event) => setDietForm({ ...dietForm, startDate: event.target.value })} /></label>
            <label className="block text-sm font-medium text-zinc-300">End date <span className="text-xs text-lime-200">Required</span><Input className="mt-2" type="date" value={dietForm.endDate} onChange={(event) => setDietForm({ ...dietForm, endDate: event.target.value })} /></label>
            <label className="block text-sm font-medium text-zinc-300">Daily calorie target (kcal) <span className="text-xs text-lime-200">Required</span><Input className="mt-2" type="number" value={dietForm.caloriesTarget} onChange={(event) => setDietForm({ ...dietForm, caloriesTarget: Number(event.target.value) })} /></label>
            <label className="block text-sm font-medium text-zinc-300">Protein target (grams) <span className="text-xs text-lime-200">Required</span><Input className="mt-2" type="number" value={dietForm.proteinGTarget} onChange={(event) => setDietForm({ ...dietForm, proteinGTarget: Number(event.target.value) })} /></label>
            <label className="block text-sm font-medium text-zinc-300">Carbs target (grams) <span className="text-xs text-zinc-500">Optional</span><Input className="mt-2" type="number" value={dietForm.carbsGTarget} onChange={(event) => setDietForm({ ...dietForm, carbsGTarget: event.target.value })} /></label>
            <label className="block text-sm font-medium text-zinc-300">Fat target (grams) <span className="text-xs text-zinc-500">Optional</span><Input className="mt-2" type="number" value={dietForm.fatGTarget} onChange={(event) => setDietForm({ ...dietForm, fatGTarget: event.target.value })} /></label>
            <label className="block text-sm font-medium text-zinc-300">Minimum completion threshold (%) <span className="text-xs text-lime-200">Required</span><Input className="mt-2" type="number" value={dietForm.completionThresholdPct} onChange={(event) => setDietForm({ ...dietForm, completionThresholdPct: Number(event.target.value) })} /></label>
            <label className="block text-sm font-medium text-zinc-300">Plan duration label <span className="text-xs text-lime-200">Required</span>
              <select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm" value={dietForm.durationLabel} onChange={(event) => setDietForm({ ...dietForm, durationLabel: event.target.value })}>
                <option>1 month</option><option>3 months</option><option>6 months</option><option>custom</option>
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium text-zinc-300">Coach notes <span className="text-xs text-zinc-500">Optional</span>
            <Input className="mt-2" value={dietForm.notes} onChange={(event) => setDietForm({ ...dietForm, notes: event.target.value })} placeholder="Protein priority, timing notes, or food preferences" />
          </label>
          {createDietPlan.error ? <p className="text-sm text-red-200">{(createDietPlan.error as Error).message}</p> : null}
          <Button disabled={!dietForm.clientUserId || !dietForm.title || !dietForm.endDate || createDietPlan.isPending} onClick={() => createDietPlan.mutate()}><Save className="h-4 w-4" /> Assign diet plan</Button>
        </div>
      </Dialog>

      <Dialog open={Boolean(selectedPlan)} onOpenChange={(open) => !open && setSelectedPlan(null)} title="Diet plan details">
        {selectedPlan ? (
          <div className="space-y-3 text-sm text-zinc-300">
            <p className="text-lg font-semibold text-white">{selectedPlan.title}</p>
            <p><span className="text-zinc-500">Client:</span> {selectedPlan.client?.displayName}</p>
            <p><span className="text-zinc-500">Dates:</span> {new Date(selectedPlan.startDate).toLocaleDateString()} to {new Date(selectedPlan.endDate).toLocaleDateString()}</p>
            <p><span className="text-zinc-500">Targets:</span> {formatNumber(selectedPlan.caloriesTarget)} kcal, {formatNumber(selectedPlan.proteinGTarget)}g protein</p>
            <p><span className="text-zinc-500">Completion threshold:</span> {selectedPlan.completionThresholdPct}%</p>
            <p><span className="text-zinc-500">Notes:</span> {selectedPlan.notes || "No notes"}</p>
          </div>
        ) : null}
      </Dialog>
    </AppShell>
  );
}
