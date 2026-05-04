"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Save, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { formatNumber } from "@/lib/utils";

export default function WorkoutSessionDetailPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const detail = useQuery({ queryKey: ["session", params.sessionId], queryFn: () => api<any>(`/api/workouts/sessions/${params.sessionId}`) });
  const session = detail.data?.session;
  const [editOpen, setEditOpen] = React.useState(false);
  const [form, setForm] = React.useState<Partial<Record<"title" | "workoutDate" | "workoutType" | "startTime" | "notes" | "status", string>>>({});
  const formValues = {
    title: form.title ?? session?.title ?? "",
    workoutDate: form.workoutDate ?? ((session?.workoutDate ?? session?.startedAt ?? "").slice(0, 10)),
    workoutType: form.workoutType ?? session?.workoutType ?? session?.sessionType ?? "training",
    startTime: form.startTime ?? session?.startTime ?? "",
    notes: form.notes ?? session?.notes ?? "",
    status: form.status ?? session?.status ?? "in_progress",
  };
  const update = useMutation({
    mutationFn: () => api(`/api/workouts/sessions/${params.sessionId}`, { method: "PATCH", body: JSON.stringify(formValues) }),
    onSuccess: () => {
      setEditOpen(false);
      queryClient.invalidateQueries({ queryKey: ["session", params.sessionId] });
      queryClient.invalidateQueries({ queryKey: ["workout-history"] });
    },
  });
  const remove = useMutation({
    mutationFn: () => api(`/api/workouts/sessions/${params.sessionId}`, { method: "DELETE" }),
    onSuccess: () => router.push("/training"),
  });

  return (
    <AppShell>
      <Link href="/training" className="text-sm font-semibold text-lime-200">Back to Training</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge>{session?.status ?? "Loading"}</Badge>
          <h1 className="mt-3 text-4xl font-black">{session?.title ?? session?.dayTemplate?.dayLabel ?? session?.template?.name ?? "Workout session"}</h1>
          <p className="mt-2 text-sm text-zinc-400">{session ? `${session.workoutType ?? session.sessionType} - ${new Date(session.workoutDate ?? session.startedAt).toLocaleString()}` : "Loading session..."}</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/training/sessions/${params.sessionId}/edit`}><Button variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link>
          <Button variant="danger" onClick={() => confirm("Delete this standalone workout/session?") && remove.mutate()}><Trash2 className="h-4 w-4" /> Delete</Button>
        </div>
      </div>

      {session ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_0.8fr]">
          <Card>
            <CardHeader><CardTitle>Exercises and sets</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <THead><TR><TH>Exercise</TH><TH>Set</TH><TH>Reps</TH><TH>Weight (kg)</TH><TH>RIR</TH><TH>RPE</TH><TH>Rest (sec)</TH><TH>Warm-up</TH></TR></THead>
                <TBody>
                  {session.sets.map((set: any) => (
                    <TR key={set.setId}><TD>{set.exercise.name}</TD><TD>{set.setNumber}</TD><TD>{set.repsCompleted}</TD><TD>{formatNumber(set.weightKg, 1)}</TD><TD>{set.rirActual ?? ""}</TD><TD>{set.rpeActual ?? ""}</TD><TD>{set.restTakenSeconds ?? ""}</TD><TD>{set.isWarmup ? "yes" : "no"}</TD></TR>
                  ))}
                </TBody>
              </Table>
              {!session.sets.length ? <p className="text-sm text-zinc-400">No strength sets were logged for this session.</p> : null}
            </CardContent>
          </Card>
          <div className="space-y-4">
            <Card>
              <CardHeader><CardTitle>Session details</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm text-zinc-300">
                <p>Type: {session.workoutType ?? session.sessionType}</p>
                <p>Date/time: {new Date(session.workoutDate ?? session.startedAt).toLocaleString()}</p>
                <p>Status: {session.status}</p>
                <p>Notes: {session.notes || "No notes"}</p>
              </CardContent>
            </Card>
            {session.cardioActivity ? (
              <Card>
                <CardHeader><CardTitle>Cardio details</CardTitle></CardHeader>
                <CardContent className="space-y-2 text-sm text-zinc-300">
                  <p>Activity type: {session.cardioActivity}</p>
                  <p>Duration: {session.cardioDurationMinutes} minutes</p>
                  <p>Distance: {session.cardioDistanceKm ?? "Optional"} km</p>
                  <p>Average heart rate: {session.cardioAverageHeartRate ?? "Optional"}</p>
                  <p>Calories burned: {session.cardioCaloriesBurned ?? "Optional"}</p>
                  <p>Intensity: {session.cardioIntensity ?? "Optional"}</p>
                </CardContent>
              </Card>
            ) : null}
            <Card>
              <CardHeader><CardTitle>PRs achieved</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm text-zinc-300">
                {(detail.data?.records ?? []).map((record: any) => <p key={record.prId}>{record.exercise.name}: {record.prType} {formatNumber(record.value, 1)}</p>)}
                {!detail.data?.records?.length ? <p className="text-zinc-400">No PRs recorded for this session.</p> : null}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Adaptive recommendations</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm text-zinc-300">
                {(session.adjustments ?? []).map((item: any) => <p key={item.adjustmentId}>{item.exercise?.name ?? "Session"}: {item.reason}</p>)}
                {!session.adjustments?.length ? <p className="text-zinc-400">No recommendations yet.</p> : null}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      <Dialog open={editOpen} onOpenChange={setEditOpen} title="Edit workout">
        <div className="space-y-4">
          <Field label="Workout title" required><Input value={formValues.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
          <Field label="Workout date" required><Input type="date" value={formValues.workoutDate} onChange={(event) => setForm({ ...form, workoutDate: event.target.value })} /></Field>
          <Field label="Workout type" required><Input value={formValues.workoutType} onChange={(event) => setForm({ ...form, workoutType: event.target.value })} /></Field>
          <Field label="Start time" helper="Optional"><Input type="time" value={formValues.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} /></Field>
          <Field label="Notes" helper="Optional"><Input value={formValues.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
          {update.error ? <p className="text-sm text-red-200">{(update.error as Error).message}</p> : null}
          <Button disabled={update.isPending} onClick={() => update.mutate()}><Save className="h-4 w-4" /> Save workout</Button>
        </div>
      </Dialog>
    </AppShell>
  );
}

function Field({ label, helper, required, children }: { label: string; helper?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-zinc-200">
      {label} <span className={required ? "text-xs text-lime-200" : "text-xs text-zinc-500"}>{required ? "Required" : helper ?? "Optional"}</span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}
