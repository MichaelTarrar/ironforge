"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, FileText, Pencil, Save } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { TrendChart } from "@/components/charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { formatNumber } from "@/lib/utils";

export default function CoachClientDetailPage() {
  const params = useParams<{ clientUserId: string }>();
  const queryClient = useQueryClient();
  const detail = useQuery({ queryKey: ["coach-client", params.clientUserId], queryFn: () => api<any>(`/api/coach/clients/${params.clientUserId}`) });
  const [note, setNote] = React.useState("");
  const [isPrivate, setPrivate] = React.useState(true);
  const createNote = useMutation({
    mutationFn: () => api("/api/coach/notes", { method: "POST", body: JSON.stringify({ clientUserId: params.clientUserId, content: note, isPrivate }) }),
    onSuccess: () => {
      setNote("");
      queryClient.invalidateQueries({ queryKey: ["coach-client", params.clientUserId] });
    },
  });
  const client = detail.data?.client;
  const metrics = (detail.data?.bodyMetrics ?? []).slice().reverse();
  const trend = metrics.map((metric: any) => ({ label: new Date(metric.recordedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }), value: metric.weightKg }));
  const nutrition = detail.data?.nutritionLogs ?? [];
  const workouts = detail.data?.workoutSessions ?? [];
  const dietPlan = detail.data?.dietPlan;
  const workoutPlans = detail.data?.workoutPlans ?? [];

  return (
    <AppShell>
      <Link href="/coach/clients" className="text-sm font-semibold text-lime-200">Back to Clients</Link>
      <div className="mt-4">
        <Badge>Coach client detail</Badge>
        <h1 className="mt-3 text-4xl font-black">{client?.displayName ?? "Client"}</h1>
        <p className="mt-2 text-sm text-zinc-400">{client?.email} - {client?.subscriptionStatus}</p>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Account info</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm text-zinc-300">
            <p>Username: @{client?.username}</p>
            <p>Height: {client?.heightCm ?? "Not set"} cm</p>
            <p>Biological sex: {client?.biologicalSex ?? "Not set"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Athletic profile</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm text-zinc-300">
            <p>Goal: {client?.athleteProfile?.primaryGoal ?? "Not set"}</p>
            <p>Level: {client?.athleteProfile?.experienceLevel ?? "Not set"}</p>
            <p>Training age: {client?.athleteProfile?.trainingAgeYears ?? 0} years</p>
            <p>Days/week: {client?.athleteProfile?.availableDaysPerWeek ?? "Not set"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Consent flags</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm text-zinc-300">
            <p>Nutrition: {detail.data?.relationship?.accessNutrition ? "yes" : "blocked"}</p>
            <p>Workouts: {detail.data?.relationship?.accessWorkouts ? "yes" : "blocked"}</p>
            <p>Metrics: {detail.data?.relationship?.accessMetrics ? "yes" : "blocked"}</p>
            <p>Plan duration: {detail.data?.relationship?.planDurationLabel ?? "Not set"}</p>
            <p>Contract start: {detail.data?.relationship?.contractStartDate ? new Date(detail.data.relationship.contractStartDate).toLocaleDateString() : "Not set"}</p>
            <p>Contract end: {detail.data?.relationship?.contractEndDate ? new Date(detail.data.relationship.contractEndDate).toLocaleDateString() : "Not set"}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader><CardTitle>Mesocycle status</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          {(detail.data?.mesocycles ?? []).map((meso: any) => (
            <div key={meso.userMesoId} className="rounded-md border border-white/10 bg-white/5 p-3 text-sm text-zinc-300">
              <p className="font-semibold text-white">{meso.template.name}</p>
              <p className="mt-1">Week {meso.currentWeek} of {meso.totalWeeks}</p>
              <Badge className="mt-2">{meso.status}</Badge>
            </div>
          ))}
          {!(detail.data?.mesocycles ?? []).length ? <p className="text-sm text-zinc-400">No mesocycles recorded.</p> : null}
        </CardContent>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader><CardTitle>Current weight trend</CardTitle></CardHeader>
          <CardContent>{trend.length ? <TrendChart data={trend} /> : <p className="text-sm text-zinc-400">Metric access is blocked or no metrics are logged.</p>}</CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Active diet plan</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm text-zinc-300">
            {dietPlan ? (
              <>
                <p className="text-lg font-bold text-white">{dietPlan.title}</p>
                <p>{formatNumber(dietPlan.caloriesTarget)} kcal, {formatNumber(dietPlan.proteinGTarget)}g protein, {dietPlan.completionThresholdPct}% threshold</p>
                <p>{new Date(dietPlan.startDate).toLocaleDateString()} to {new Date(dietPlan.endDate).toLocaleDateString()}</p>
              </>
            ) : <p className="text-zinc-400">No active diet plan assigned.</p>}
            {dietPlan ? <div className="mt-3 flex gap-2"><Link href={`/coach/diet-plans/${dietPlan.planId}`}><Button size="sm" variant="secondary"><Eye className="h-4 w-4" /> View</Button></Link><Link href={`/coach/diet-plans/${dietPlan.planId}/edit`}><Button size="sm" variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link></div> : null}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader><CardTitle>Assigned workout plans</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Plan</TH><TH>Type</TH><TH>Status</TH><TH>Completion</TH><TH>Actions</TH></TR></THead>
            <TBody>
              {workoutPlans.map((plan: any) => <TR key={plan.planId}><TD>{plan.title}</TD><TD>{plan.workoutType}</TD><TD><Badge>{plan.status}</Badge></TD><TD>{plan.completions?.[0]?.completionScore ?? 0}%</TD><TD><div className="flex gap-2"><Link href={`/coach/workout-plans/${plan.planId}`}><Button size="sm" variant="secondary"><Eye className="h-4 w-4" /> View</Button></Link><Link href={`/coach/workout-plans/${plan.planId}/edit`}><Button size="sm" variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link></div></TD></TR>)}
              {!workoutPlans.length ? <TR><TD colSpan={5}>No workout plans assigned.</TD></TR> : null}
            </TBody>
          </Table>
          <Link href={`/coach/clients/${params.clientUserId}/workout-plans`}><Button className="mt-3" variant="secondary">View all workout plans</Button></Link>
        </CardContent>
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Nutrition logs</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <THead><TR><TH>Date</TH><TH>Meal</TH><TH>Food</TH><TH>Qty (g)</TH><TH>Calories</TH><TH>Protein (g)</TH></TR></THead>
              <TBody>{nutrition.map((log: any) => <TR key={log.logId}><TD>{new Date(log.logDate).toLocaleDateString()}</TD><TD>{log.mealSlot}</TD><TD>{log.food.name}</TD><TD>{log.quantityG}</TD><TD>{formatNumber(log.caloriesLogged)}</TD><TD>{formatNumber(log.proteinLogged, 1)}</TD></TR>)}</TBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Workout sessions</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <THead><TR><TH>Workout</TH><TH>Date</TH><TH>Status</TH><TH>Sets</TH></TR></THead>
              <TBody>{workouts.map((session: any) => <TR key={session.sessionId}><TD>{session.title ?? session.workoutType ?? "Workout"}</TD><TD>{new Date(session.startedAt).toLocaleDateString()}</TD><TD><Badge>{session.status}</Badge></TD><TD>{session.sets?.length ?? 0}</TD></TR>)}</TBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader><CardTitle>Coach private notes</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <label className="block text-sm font-medium text-zinc-200">Note content <span className="text-xs text-lime-200">Required</span>
            <Input className="mt-2" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Observation, decision, or check-in note" />
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={isPrivate} onChange={(event) => setPrivate(event.target.checked)} />Private to coach</label>
          {createNote.error ? <p className="text-sm text-red-200">{(createNote.error as Error).message}</p> : null}
          <Button disabled={!note || createNote.isPending} onClick={() => createNote.mutate()}><Save className="h-4 w-4" /> Save note</Button>
          <div className="grid gap-2">
            {(detail.data?.notes ?? []).map((item: any) => (
              <div key={item.noteId} className="rounded-md border border-white/10 bg-white/5 p-3 text-sm text-zinc-300">
                <p className="flex items-center gap-2 font-semibold text-white"><FileText className="h-4 w-4 text-lime-200" />{item.isPrivate ? "Private" : "Shared"} note</p>
                <p className="mt-1">{item.content}</p>
                <p className="mt-1 text-xs text-zinc-500">{new Date(item.createdAt).toLocaleString()}</p>
                <div className="mt-2 flex gap-2"><Link href={`/coach/notes/${item.noteId}`}><Button size="sm" variant="secondary"><Eye className="h-4 w-4" /> View</Button></Link><Link href={`/coach/notes/${item.noteId}/edit`}><Button size="sm" variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </AppShell>
  );
}
