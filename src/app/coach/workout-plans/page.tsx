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
import { todayIso } from "@/lib/utils";

const blank = {
  clientUserId: "",
  title: "Assigned bench session",
  description: "",
  assignedDate: todayIso(),
  dueDate: "",
  workoutType: "strength",
  completionRule: "exact_match",
  status: "assigned",
  notes: "",
};

export default function CoachWorkoutPlansPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState(blank);
  const [exercise, setExercise] = React.useState({ exerciseId: "", setsRequired: 3, repsTarget: 8, repsMin: 8, repsMax: 10, weightTargetKg: "", rirTarget: "", rpeTarget: "", restSecondsTarget: 120, warmupAllowed: true, notes: "" });
  const [cardio, setCardio] = React.useState({ activityType: "running", durationTargetMinutes: 30, distanceTargetKm: "", intensityTarget: "moderate", caloriesBurnedTarget: "", averageHeartRateTarget: "", notes: "" });
  const clients = useQuery({ queryKey: ["coach-clients"], queryFn: () => api<any>("/api/coach/clients") });
  const plans = useQuery({ queryKey: ["coach-workout-plans"], queryFn: () => api<any>("/api/coach/workout-plans") });
  const exercises = useQuery({ queryKey: ["exercises"], queryFn: () => api<any>("/api/exercises") });
  const createPlan = useMutation({
    mutationFn: () => {
      const selected = (exercises.data?.exercises ?? []).find((item: any) => item.exerciseId === exercise.exerciseId) ?? exercises.data?.exercises?.[0];
      return api("/api/coach/workout-plans", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          dueDate: form.dueDate || undefined,
          exercises: ["strength", "hypertrophy", "conditioning", "sport", "custom"].includes(form.workoutType) ? [{
            exerciseId: selected?.exerciseId,
            exerciseName: selected?.name ?? "Exercise",
            setsRequired: Number(exercise.setsRequired),
            repsTarget: Number(exercise.repsTarget),
            repsMin: Number(exercise.repsMin),
            repsMax: Number(exercise.repsMax),
            weightTargetKg: exercise.weightTargetKg ? Number(exercise.weightTargetKg) : undefined,
            rirTarget: exercise.rirTarget ? Number(exercise.rirTarget) : undefined,
            rpeTarget: exercise.rpeTarget ? Number(exercise.rpeTarget) : undefined,
            restSecondsTarget: Number(exercise.restSecondsTarget),
            warmupAllowed: exercise.warmupAllowed,
            notes: exercise.notes || undefined,
          }] : [],
          cardioItems: ["cardio", "mobility", "recovery"].includes(form.workoutType) ? [{
            activityType: cardio.activityType,
            durationTargetMinutes: Number(cardio.durationTargetMinutes),
            distanceTargetKm: cardio.distanceTargetKm ? Number(cardio.distanceTargetKm) : undefined,
            intensityTarget: cardio.intensityTarget || undefined,
            caloriesBurnedTarget: cardio.caloriesBurnedTarget ? Number(cardio.caloriesBurnedTarget) : undefined,
            averageHeartRateTarget: cardio.averageHeartRateTarget ? Number(cardio.averageHeartRateTarget) : undefined,
            notes: cardio.notes || undefined,
          }] : [],
        }),
      });
    },
    onSuccess: () => {
      setOpen(false);
      setForm(blank);
      queryClient.invalidateQueries({ queryKey: ["coach-workout-plans"] });
      queryClient.invalidateQueries({ queryKey: ["coach-clients"] });
    },
  });
  const activeClients = clients.data?.clients ?? [];
  const strengthLike = ["strength", "hypertrophy", "conditioning", "sport", "custom"].includes(form.workoutType);
  return (
    <AppShell>
      <Link href="/coach" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Coach Dashboard</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge>Workout plans</Badge>
          <h1 className="mt-3 text-4xl font-black">Workout Plans</h1>
          <p className="mt-2 text-sm text-zinc-400">Create exact, trackable workout prescriptions and review client completion evidence.</p>
        </div>
        <Button onClick={() => { setForm({ ...blank, clientUserId: activeClients[0]?.client?.userId ?? "" }); setOpen(true); }}><Plus className="h-4 w-4" /> Assign Workout</Button>
      </div>
      <Card className="mt-6">
        <CardHeader><CardTitle>Assigned workout plans</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Title</TH><TH>Client</TH><TH>Type</TH><TH>Due</TH><TH>Status</TH><TH>Rule</TH><TH>Submitted</TH><TH>Actions</TH></TR></THead>
            <TBody>
              {(plans.data?.plans ?? []).map((plan: any) => (
                <TR key={plan.planId}>
                  <TD>{plan.title}<span className="block text-xs text-zinc-500">{plan.description ?? "No description"}</span></TD>
                  <TD>{plan.client?.displayName}</TD>
                  <TD>{plan.workoutType}</TD>
                  <TD>{plan.dueDate ? new Date(plan.dueDate).toLocaleDateString() : "open"}</TD>
                  <TD><Badge>{plan.status}</Badge></TD>
                  <TD>{plan.completionRule}</TD>
                  <TD>{plan.completions?.[0]?.workoutSession ? "yes" : "not yet"}</TD>
                  <TD><div className="flex flex-wrap gap-2"><Link href={`/coach/workout-plans/${plan.planId}`}><Button size="sm" variant="secondary"><Eye className="h-4 w-4" /> View</Button></Link><Link href={`/coach/workout-plans/${plan.planId}/edit`}><Button size="sm" variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link></div></TD>
                </TR>
              ))}
              {plans.isLoading ? <TR><TD colSpan={8}>Loading workout plans...</TD></TR> : null}
              {!plans.isLoading && !(plans.data?.plans ?? []).length ? <TR><TD colSpan={8}>No workout plans assigned yet.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
      <Dialog open={open} onOpenChange={setOpen} title="Assign trackable workout">
        <div className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          <Field label="Client" required><Select value={form.clientUserId} options={activeClients.map((relationship: any) => relationship.client.userId)} labels={activeClients.map((relationship: any) => relationship.client.displayName)} onChange={(value) => setForm({ ...form, clientUserId: value })} /></Field>
          <Field label="Workout name/title" required><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
          <Field label="Description" helper="Optional"><Input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Assigned date" required><Input type="date" value={form.assignedDate} onChange={(event) => setForm({ ...form, assignedDate: event.target.value })} /></Field>
            <Field label="Due date" helper="Optional"><Input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></Field>
            <Field label="Workout type" required><Select value={form.workoutType} options={["strength", "hypertrophy", "cardio", "mobility", "recovery", "conditioning", "sport", "custom"]} onChange={(value) => setForm({ ...form, workoutType: value })} /></Field>
            <Field label="Completion rule" required><Select value={form.completionRule} options={["exact_match", "minimum_sets", "minimum_duration", "minimum_distance", "manual_review"]} onChange={(value) => setForm({ ...form, completionRule: value })} /></Field>
          </div>
          {strengthLike ? (
            <div className="rounded-md border border-white/10 bg-white/5 p-3">
              <p className="mb-3 text-sm font-semibold text-white">Strength prescription (matches standalone workout fields)</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Exercise name/select" required><Select value={exercise.exerciseId || exercises.data?.exercises?.[0]?.exerciseId || ""} options={(exercises.data?.exercises ?? []).map((item: any) => item.exerciseId)} labels={(exercises.data?.exercises ?? []).map((item: any) => item.name)} onChange={(value) => setExercise({ ...exercise, exerciseId: value })} /></Field>
                <Field label="Set number (required count)" required><Input type="number" value={exercise.setsRequired} onChange={(event) => setExercise({ ...exercise, setsRequired: Number(event.target.value) })} /></Field>
                <Field label="Reps completed target" required><Input type="number" value={exercise.repsTarget} onChange={(event) => setExercise({ ...exercise, repsTarget: Number(event.target.value) })} /></Field>
                <Field label="Reps min" required><Input type="number" value={exercise.repsMin} onChange={(event) => setExercise({ ...exercise, repsMin: Number(event.target.value) })} /></Field>
                <Field label="Reps max" helper="Optional"><Input type="number" value={exercise.repsMax} onChange={(event) => setExercise({ ...exercise, repsMax: Number(event.target.value) })} /></Field>
                <Field label="Weight in kg target" helper="Optional"><Input type="number" value={exercise.weightTargetKg} onChange={(event) => setExercise({ ...exercise, weightTargetKg: event.target.value })} /></Field>
                <Field label="RIR target" helper="Optional"><Input type="number" value={exercise.rirTarget} onChange={(event) => setExercise({ ...exercise, rirTarget: event.target.value })} /></Field>
                <Field label="RPE target" helper="Optional"><Input type="number" value={exercise.rpeTarget} onChange={(event) => setExercise({ ...exercise, rpeTarget: event.target.value })} /></Field>
                <Field label="Rest period in seconds target" helper="Optional"><Input type="number" value={exercise.restSecondsTarget} onChange={(event) => setExercise({ ...exercise, restSecondsTarget: Number(event.target.value) })} /></Field>
              </div>
            </div>
          ) : (
            <div className="rounded-md border border-white/10 bg-white/5 p-3">
              <p className="mb-3 text-sm font-semibold text-white">Cardio / mobility prescription</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Activity type" required><Input value={cardio.activityType} onChange={(event) => setCardio({ ...cardio, activityType: event.target.value })} /></Field>
                <Field label="Duration minutes" required><Input type="number" value={cardio.durationTargetMinutes} onChange={(event) => setCardio({ ...cardio, durationTargetMinutes: Number(event.target.value) })} /></Field>
                <Field label="Distance km" helper="Optional"><Input type="number" value={cardio.distanceTargetKm} onChange={(event) => setCardio({ ...cardio, distanceTargetKm: event.target.value })} /></Field>
                <Field label="Intensity" helper="Optional"><Input value={cardio.intensityTarget} onChange={(event) => setCardio({ ...cardio, intensityTarget: event.target.value })} /></Field>
              </div>
            </div>
          )}
          <Field label="Coach notes" helper="Optional"><Input value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
          {createPlan.error ? <p className="rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{(createPlan.error as Error).message}</p> : null}
          <Button disabled={!form.clientUserId || createPlan.isPending} onClick={() => createPlan.mutate()}><Save className="h-4 w-4" /> Save assignment</Button>
        </div>
      </Dialog>
    </AppShell>
  );
}

function Field({ label, helper, required, children }: { label: string; helper?: string; required?: boolean; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-zinc-200">{label} <span className={required ? "text-xs text-lime-200" : "text-xs text-zinc-500"}>{required ? "Required" : helper ?? "Optional"}</span><span className="mt-2 block">{children}</span></label>;
}

function Select({ value, options, labels, onChange }: { value: string; options: string[]; labels?: string[]; onChange: (value: string) => void }) {
  return <select className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white" value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option, index) => <option key={option} value={option}>{labels?.[index] ?? option}</option>)}</select>;
}
