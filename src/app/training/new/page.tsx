"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Bike, Plus, Save, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { todayIso } from "@/lib/utils";

const workoutTypes = ["strength", "hypertrophy", "cardio", "mobility", "recovery", "conditioning", "sport", "custom"];
const cardioActivities = ["jogging", "running", "cycling", "swimming", "rowing", "walking", "stairmaster", "elliptical", "custom cardio"];
const intensities = ["easy", "moderate", "hard", "max effort"];

export default function NewWorkoutPage() {
  const router = useRouter();
  const exercises = useQuery({ queryKey: ["exercises"], queryFn: () => api<any>("/api/exercises") });
  const [form, setForm] = React.useState({
    title: "Standalone workout",
    workoutDate: todayIso(),
    workoutType: "strength",
    startTime: "",
    notes: "",
    cardioActivity: "running",
    cardioDurationMinutes: "",
    cardioDistanceKm: "",
    cardioAverageHeartRate: "",
    cardioCaloriesBurned: "",
    cardioIntensity: "moderate",
  });
  const [sets, setSets] = React.useState<any[]>([]);
  const selectedExercise = exercises.data?.exercises?.[0]?.exerciseId ?? "";
  const [draftSet, setDraftSet] = React.useState({ exerciseId: "", setNumber: 1, repsCompleted: 10, weightKg: 60, rirActual: 2, rpeActual: 8, restTakenSeconds: 120, isWarmup: false, notes: "" });
  const save = useMutation({
    mutationFn: () => api<any>("/api/workouts/standalone", {
      method: "POST",
      body: JSON.stringify({
        ...form,
        cardioDurationMinutes: form.cardioDurationMinutes ? Number(form.cardioDurationMinutes) : undefined,
        cardioDistanceKm: form.cardioDistanceKm ? Number(form.cardioDistanceKm) : undefined,
        cardioAverageHeartRate: form.cardioAverageHeartRate ? Number(form.cardioAverageHeartRate) : undefined,
        cardioCaloriesBurned: form.cardioCaloriesBurned ? Number(form.cardioCaloriesBurned) : undefined,
        sets,
      }),
    }),
    onSuccess: (data) => router.push(`/training/sessions/${data.session.sessionId}`),
  });

  function addSet() {
    const exerciseId = draftSet.exerciseId || selectedExercise;
    if (!exerciseId) return;
    setSets((current) => [...current, { ...draftSet, exerciseId, setNumber: current.length + 1 }]);
    setDraftSet((current) => ({ ...current, setNumber: sets.length + 2 }));
  }

  const strengthLike = ["strength", "hypertrophy", "conditioning", "sport", "custom"].includes(form.workoutType);

  return (
    <AppShell>
      <Link href="/training" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Training</Link>
      <Badge>Standalone logging</Badge>
      <h1 className="mt-3 text-4xl font-black">Log workout</h1>
      <p className="mt-2 text-sm text-zinc-400">Create a standalone strength, cardio, mobility, recovery, or custom session backed by the workout API.</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <Card>
          <CardHeader><CardTitle>Workout details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Field label="Workout name/title" required><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
            <Field label="Workout date" required><Input type="date" value={form.workoutDate} onChange={(event) => setForm({ ...form, workoutDate: event.target.value })} /></Field>
            <Field label="Workout type" required><Select value={form.workoutType} options={workoutTypes} onChange={(value) => setForm({ ...form, workoutType: value })} /></Field>
            <Field label="Start time" helper="Optional"><Input type="time" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} /></Field>
            <Field label="Notes" helper="Optional"><Input value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Session context, energy, intent, or coach notes" /></Field>
            {form.workoutType === "cardio" ? (
              <div className="space-y-4 rounded-md border border-cyan-300/20 bg-cyan-300/10 p-4">
                <div className="flex items-center gap-2 font-semibold text-cyan-100"><Bike className="h-4 w-4" /> Cardio details</div>
                <Field label="Activity type" required><Select value={form.cardioActivity} options={cardioActivities} onChange={(value) => setForm({ ...form, cardioActivity: value })} /></Field>
                <Field label="Duration in minutes" required><Input type="number" value={form.cardioDurationMinutes} onChange={(event) => setForm({ ...form, cardioDurationMinutes: event.target.value })} /></Field>
                <Field label="Distance in km" helper="Optional"><Input type="number" value={form.cardioDistanceKm} onChange={(event) => setForm({ ...form, cardioDistanceKm: event.target.value })} /></Field>
                <Field label="Average heart rate" helper="Optional"><Input type="number" value={form.cardioAverageHeartRate} onChange={(event) => setForm({ ...form, cardioAverageHeartRate: event.target.value })} /></Field>
                <Field label="Calories burned" helper="Optional"><Input type="number" value={form.cardioCaloriesBurned} onChange={(event) => setForm({ ...form, cardioCaloriesBurned: event.target.value })} /></Field>
                <Field label="Intensity" required><Select value={form.cardioIntensity} options={intensities} onChange={(value) => setForm({ ...form, cardioIntensity: value })} /></Field>
              </div>
            ) : null}
            {save.error ? <p className="rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{(save.error as Error).message}</p> : null}
            <Button disabled={!form.title || save.isPending} onClick={() => save.mutate()}><Save className="h-4 w-4" /> Save workout</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Exercises and sets</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {strengthLike ? (
              <>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Exercise name/select" required><Select value={draftSet.exerciseId || selectedExercise} options={(exercises.data?.exercises ?? []).map((exercise: any) => exercise.exerciseId)} labels={(exercises.data?.exercises ?? []).map((exercise: any) => exercise.name)} onChange={(value) => setDraftSet({ ...draftSet, exerciseId: value })} /></Field>
                  <Field label="Set number" required><Input type="number" value={sets.length + 1} readOnly /></Field>
                  <Field label="Reps completed" required><Input type="number" value={draftSet.repsCompleted} onChange={(event) => setDraftSet({ ...draftSet, repsCompleted: Number(event.target.value) })} /></Field>
                  <Field label="Weight in kg" required><Input type="number" value={draftSet.weightKg} onChange={(event) => setDraftSet({ ...draftSet, weightKg: Number(event.target.value) })} /></Field>
                  <Field label="RIR" helper="Optional"><Input type="number" value={draftSet.rirActual} onChange={(event) => setDraftSet({ ...draftSet, rirActual: Number(event.target.value) })} /></Field>
                  <Field label="RPE" helper="Optional"><Input type="number" value={draftSet.rpeActual} onChange={(event) => setDraftSet({ ...draftSet, rpeActual: Number(event.target.value) })} /></Field>
                  <Field label="Rest period in seconds" helper="Optional"><Input type="number" value={draftSet.restTakenSeconds} onChange={(event) => setDraftSet({ ...draftSet, restTakenSeconds: Number(event.target.value) })} /></Field>
                  <Field label="Set notes" helper="Optional"><Input value={draftSet.notes} onChange={(event) => setDraftSet({ ...draftSet, notes: event.target.value })} /></Field>
                  <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={draftSet.isWarmup} onChange={(event) => setDraftSet({ ...draftSet, isWarmup: event.target.checked })} />Warm-up set</label>
                </div>
                <Button variant="secondary" onClick={addSet}><Plus className="h-4 w-4" /> Add set</Button>
              </>
            ) : <p className="text-sm text-zinc-400">This workout type does not require strength sets. Add notes in the workout details panel.</p>}
            <Table>
              <THead><TR><TH>Exercise</TH><TH>Set</TH><TH>Reps</TH><TH>Weight (kg)</TH><TH>RIR</TH><TH>RPE</TH><TH></TH></TR></THead>
              <TBody>
                {sets.map((set, index) => (
                  <TR key={`${set.exerciseId}-${index}`}>
                    <TD>{(exercises.data?.exercises ?? []).find((exercise: any) => exercise.exerciseId === set.exerciseId)?.name ?? "Exercise"}</TD>
                    <TD>{set.setNumber}</TD><TD>{set.repsCompleted}</TD><TD>{set.weightKg}</TD><TD>{set.rirActual}</TD><TD>{set.rpeActual}</TD>
                    <TD><Button size="sm" variant="danger" onClick={() => setSets((current) => current.filter((_, itemIndex) => itemIndex !== index))}><Trash2 className="h-4 w-4" /></Button></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </div>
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

function Select({ value, options, labels, onChange }: { value: string; options: string[]; labels?: string[]; onChange: (value: string) => void }) {
  return (
    <select className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white" value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((option, index) => <option key={option} value={option}>{labels?.[index] ?? option}</option>)}
    </select>
  );
}
