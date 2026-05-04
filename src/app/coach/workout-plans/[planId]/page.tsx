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

export default function CoachWorkoutPlanDetailPage() {
  const params = useParams<{ planId: string }>();
  const queryClient = useQueryClient();
  const detail = useQuery({ queryKey: ["coach-workout-plan", params.planId], queryFn: () => api<any>(`/api/coach/workout-plans/${params.planId}`) });
  const cancel = useMutation({
    mutationFn: () => api(`/api/coach/workout-plans/${params.planId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["coach-workout-plan", params.planId] }),
  });
  const plan = detail.data?.plan;
  const completion = plan?.completions?.[0];
  const session = completion?.workoutSession;
  return (
    <AppShell>
      <Link href="/coach/workout-plans" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Workout Plans</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge>Workout prescription</Badge>
          <h1 className="mt-3 text-4xl font-black">{plan?.title ?? "Workout plan"}</h1>
          <p className="mt-2 text-sm text-zinc-400">{plan?.client?.displayName} - {plan?.workoutType} - {plan?.completionRule}</p>
        </div>
        {plan ? <div className="flex gap-2"><Link href={`/coach/workout-plans/${plan.planId}/edit`}><Button variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link><Button variant="danger" disabled={cancel.isPending || plan.status === "cancelled"} onClick={() => confirm("Cancel this assigned workout?") && cancel.mutate()}><XCircle className="h-4 w-4" /> Cancel</Button></div> : null}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Info label="Client" value={plan?.client?.displayName ?? ""} />
        <Info label="Status" value={plan?.status ?? ""} />
        <Info label="Completed" value={plan?.completedAt ? new Date(plan.completedAt).toLocaleString() : "Not completed"} />
      </div>
      <Card className="mt-4">
        <CardHeader><CardTitle>Prescription details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-zinc-300">{plan?.description ?? "No description."}</p>
          <p className="text-sm text-zinc-400">Assigned {plan?.assignedDate ? new Date(plan.assignedDate).toLocaleDateString() : "unknown"} - Due {plan?.dueDate ? new Date(plan.dueDate).toLocaleDateString() : "open"}</p>
          <Table>
            <THead><TR><TH>Exercise</TH><TH>Sets</TH><TH>Reps</TH><TH>Weight</TH><TH>Targets</TH></TR></THead>
            <TBody>{(plan?.exercises ?? []).map((item: any) => <TR key={item.itemId}><TD>{item.exerciseName}</TD><TD>{item.setsRequired}</TD><TD>{item.repsTarget ?? `${item.repsMin ?? ""}-${item.repsMax ?? ""}`}</TD><TD>{item.weightTargetKg ? `${item.weightTargetKg} kg` : "Any"}</TD><TD>RIR {item.rirTarget ?? "-"} / RPE {item.rpeTarget ?? "-"}</TD></TR>)}</TBody>
          </Table>
          <Table>
            <THead><TR><TH>Activity</TH><TH>Duration</TH><TH>Distance</TH><TH>Intensity</TH><TH>Calories</TH></TR></THead>
            <TBody>{(plan?.cardioItems ?? []).map((item: any) => <TR key={item.cardioId}><TD>{item.activityType}</TD><TD>{item.durationTargetMinutes} min</TD><TD>{item.distanceTargetKm ? `${item.distanceTargetKm} km` : "-"}</TD><TD>{item.intensityTarget ?? "-"}</TD><TD>{item.caloriesBurnedTarget ?? "-"}</TD></TR>)}</TBody>
          </Table>
        </CardContent>
      </Card>
      <Card className="mt-4">
        <CardHeader><CardTitle>Client submission</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-zinc-300">Completion: <Badge>{completion?.status ?? "not started"}</Badge> - Score {formatNumber(completion?.completionScore)}%</p>
          {(completion?.missingRequirements ?? []).map((item: string) => <p key={item} className="rounded-md border border-amber-300/20 bg-amber-300/10 p-2 text-sm text-amber-100">{item}</p>)}
          {session ? (
            <>
              <p className="text-sm text-zinc-400">{session.title} - {session.workoutDate ? new Date(session.workoutDate).toLocaleDateString() : new Date(session.startedAt).toLocaleDateString()}</p>
              <Table>
                <THead><TR><TH>Exercise</TH><TH>Set</TH><TH>Reps</TH><TH>Weight</TH><TH>RIR/RPE</TH></TR></THead>
                <TBody>{(session.sets ?? []).map((set: any) => <TR key={set.setId}><TD>{set.exercise?.name}</TD><TD>{set.setNumber}</TD><TD>{set.repsCompleted}</TD><TD>{set.weightKg}</TD><TD>{set.rirActual ?? "-"} / {set.rpeActual ?? "-"}</TD></TR>)}</TBody>
              </Table>
              {session.cardioDurationMinutes ? <p className="text-sm text-zinc-300">Cardio: {session.cardioActivity}, {session.cardioDurationMinutes} min, {session.cardioDistanceKm ?? 0} km</p> : null}
            </>
          ) : <p className="text-sm text-zinc-400">Client has not submitted this workout yet.</p>}
        </CardContent>
      </Card>
    </AppShell>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <Card className="p-4"><p className="text-xs uppercase text-zinc-500">{label}</p><p className="mt-2 font-semibold text-white">{value || "Not set"}</p></Card>;
}
