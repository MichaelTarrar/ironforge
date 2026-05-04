"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Play } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { formatNumber } from "@/lib/utils";

export default function AssignedTrainingDetailPage() {
  const params = useParams<{ planId: string }>();
  const detail = useQuery({ queryKey: ["assigned-training", params.planId], queryFn: () => api<any>(`/api/training/assigned/${params.planId}`) });
  const plan = detail.data?.plan;
  const completion = plan?.completions?.[0];
  return (
    <AppShell>
      <Link href="/training/assigned" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Assigned Training</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge>Assigned workout</Badge>
          <h1 className="mt-3 text-4xl font-black">{plan?.title ?? "Assigned workout"}</h1>
          <p className="mt-2 text-sm text-zinc-400">{plan?.description ?? "Workout prescription from your coach."}</p>
        </div>
        {plan ? <Link href={`/training/assigned/${plan.planId}/start`}><Button><Play className="h-4 w-4" /> Start / Continue</Button></Link> : null}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Info label="Coach" value={plan?.coach?.displayName ?? ""} />
        <Info label="Status" value={plan?.status ?? ""} />
        <Info label="Completion rule" value={plan?.completionRule ?? ""} />
        <Info label="Assigned" value={plan?.assignedDate ? new Date(plan.assignedDate).toLocaleDateString() : ""} />
        <Info label="Due" value={plan?.dueDate ? new Date(plan.dueDate).toLocaleDateString() : "Open"} />
        <Info label="Completed" value={plan?.completedAt ? new Date(plan.completedAt).toLocaleString() : "Not completed"} />
      </div>
      <Card className="mt-4">
        <CardHeader><CardTitle>Strength / hypertrophy prescription</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Exercise</TH><TH>Sets</TH><TH>Reps</TH><TH>Weight</TH><TH>RIR/RPE</TH><TH>Rest</TH><TH>Notes</TH></TR></THead>
            <TBody>
              {(plan?.exercises ?? []).map((item: any) => <TR key={item.itemId}><TD>{item.exerciseName}</TD><TD>{item.setsRequired}</TD><TD>{item.repsTarget ?? `${item.repsMin ?? ""}-${item.repsMax ?? ""}`}</TD><TD>{item.weightTargetKg ? `${formatNumber(item.weightTargetKg, 1)} kg` : "Any"}</TD><TD>{item.rirTarget ?? "-"} / {item.rpeTarget ?? "-"}</TD><TD>{item.restSecondsTarget ? `${item.restSecondsTarget}s` : "-"}</TD><TD>{item.notes ?? ""}</TD></TR>)}
              {!(plan?.exercises ?? []).length ? <TR><TD colSpan={7}>No strength prescription.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
      <Card className="mt-4">
        <CardHeader><CardTitle>Cardio / mobility prescription</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Activity</TH><TH>Duration</TH><TH>Distance</TH><TH>Intensity</TH><TH>Calories</TH><TH>Notes</TH></TR></THead>
            <TBody>
              {(plan?.cardioItems ?? []).map((item: any) => <TR key={item.cardioId}><TD>{item.activityType}</TD><TD>{item.durationTargetMinutes} min</TD><TD>{item.distanceTargetKm ? `${item.distanceTargetKm} km` : "-"}</TD><TD>{item.intensityTarget ?? "-"}</TD><TD>{item.caloriesBurnedTarget ?? "-"}</TD><TD>{item.notes ?? ""}</TD></TR>)}
              {!(plan?.cardioItems ?? []).length ? <TR><TD colSpan={6}>No cardio or mobility prescription.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
      <Card className="mt-4">
        <CardHeader><CardTitle>Latest progress</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm text-zinc-300">
          <p>Status: <Badge>{completion?.status ?? "not started"}</Badge></p>
          <p>Completion score: {formatNumber(completion?.completionScore)}%</p>
          {(completion?.missingRequirements ?? []).map((item: string) => <p key={item} className="rounded-md border border-amber-300/20 bg-amber-300/10 p-2 text-amber-100">{item}</p>)}
          {completion?.workoutSession ? <Link href={`/training/sessions/${completion.workoutSession.sessionId}`}><Button variant="secondary">View submitted workout</Button></Link> : null}
        </CardContent>
      </Card>
    </AppShell>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <Card className="p-4"><p className="text-xs uppercase text-zinc-500">{label}</p><p className="mt-2 font-semibold text-white">{value || "Not set"}</p></Card>;
}
