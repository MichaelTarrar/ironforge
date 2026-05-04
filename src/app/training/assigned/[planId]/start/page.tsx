"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { todayIso } from "@/lib/utils";

const workoutTypes = ["strength", "hypertrophy", "cardio", "mobility", "recovery", "conditioning", "sport", "custom"];

export default function StartAssignedWorkoutPage() {
  const params = useParams<{ planId: string }>();
  const router = useRouter();
  const planQuery = useQuery({ queryKey: ["assigned-training", params.planId], queryFn: () => api<any>(`/api/training/assigned/${params.planId}`) });
  const exercises = useQuery({ queryKey: ["exercises"], queryFn: () => api<any>("/api/exercises") });
  const plan = planQuery.data?.plan;
  const [sessionId, setSessionId] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [form, setForm] = React.useState({
    title: "",
    workoutDate: todayIso(),
    workoutType: "strength",
    startTime: "",
    notes: "",
    cardioActivity: "",
    cardioDurationMinutes: "",
    cardioDistanceKm: "",
    cardioAverageHeartRate: "",
    cardioCaloriesBurned: "",
    cardioIntensity: "",
    status: "completed",
  });
  const [draftSet, setDraftSet] = React.useState({ exerciseId: "", repsCompleted: 8, weightKg: 60, rirActual: 2, rpeActual: 8, restTakenSeconds: 120, isWarmup: false, notes: "" });
  const [sets, setSets] = React.useState<any[]>([]);

  React.useEffect(() => {
    if (!plan) return;
    setForm((current) => ({
      ...current,
      title: current.title || plan.title,
      workoutType: plan.workoutType,
      notes: current.notes || plan.notes || "",
      cardioActivity: current.cardioActivity || plan.cardioItems?.[0]?.activityType || "",
      cardioDurationMinutes: current.cardioDurationMinutes || (plan.cardioItems?.[0]?.durationTargetMinutes ? String(plan.cardioItems[0].durationTargetMinutes) : ""),
      cardioDistanceKm: current.cardioDistanceKm || (plan.cardioItems?.[0]?.distanceTargetKm ? String(plan.cardioItems[0].distanceTargetKm) : ""),
      cardioIntensity: current.cardioIntensity || plan.cardioItems?.[0]?.intensityTarget || "",
    }));
    if (!sets.length && plan.exercises?.length) {
      const seededSets = plan.exercises.flatMap((item: any) => Array.from({ length: item.setsRequired }, (_unused, index) => ({
        exerciseId: item.exerciseId ?? "",
        setNumber: index + 1,
        repsCompleted: item.repsTarget ?? item.repsMin ?? 8,
        weightKg: item.weightTargetKg ?? 0,
        rirActual: item.rirTarget ?? 2,
        rpeActual: item.rpeTarget ?? 8,
        restTakenSeconds: item.restSecondsTarget ?? 120,
        isWarmup: false,
        notes: item.notes ?? "",
      })));
      setSets(seededSets);
    }
  }, [plan, sets.length]);

  const start = useMutation({
    mutationFn: () => api<any>(`/api/training/assigned/${params.planId}/start`, { method: "POST" }),
    onSuccess: (data) => {
      setSessionId(data.session.sessionId);
      setMessage("Workout started. Fill in actuals and submit when finished.");
    },
  });
  const complete = useMutation({
    mutationFn: () => api<any>(`/api/training/assigned/${params.planId}/complete`, {
      method: "POST",
      body: JSON.stringify({
        ...form,
        sessionId: sessionId || undefined,
        cardioDurationMinutes: form.cardioDurationMinutes ? Number(form.cardioDurationMinutes) : undefined,
        cardioDistanceKm: form.cardioDistanceKm ? Number(form.cardioDistanceKm) : undefined,
        cardioAverageHeartRate: form.cardioAverageHeartRate ? Number(form.cardioAverageHeartRate) : undefined,
        cardioCaloriesBurned: form.cardioCaloriesBurned ? Number(form.cardioCaloriesBurned) : undefined,
        sets,
      }),
    }),
    onSuccess: (data) => {
      setMessage(data.message);
      if (data.status === "completed") router.push(`/training/assigned/${params.planId}`);
    },
  });

  function addSet() {
    const exerciseId = draftSet.exerciseId || exercises.data?.exercises?.[0]?.exerciseId;
    if (!exerciseId) return;
    setSets((current) => [...current, { ...draftSet, exerciseId, setNumber: current.length + 1 }]);
  }

  const strengthLike = ["strength", "hypertrophy", "conditioning", "sport", "custom"].includes(form.workoutType);

  return (
    <AppShell>
      <Link href={`/training/assigned/${params.planId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Assignment</Link>
      <Badge className="mt-5">Assigned workout entry</Badge>
      <h1 className="mt-3 text-4xl font-black">{plan?.title ?? "Start assigned workout"}</h1>
      <p className="mt-2 text-sm text-zinc-400">Log your actual workout. The app compares this submission against your coach's prescription.</p>
      {message ? <p className="mt-4 rounded-md border border-lime-300/30 bg-lime-300/10 p-3 text-sm text-lime-100">{message}</p> : null}
      {(start.error || complete.error) ? <p className="mt-4 rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{((start.error || complete.error) as Error).message}</p> : null}
      <div className="mt-6 grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <Card>
          <CardHeader><CardTitle>Workout details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Button variant="secondary" disabled={Boolean(sessionId) || start.isPending} onClick={() => start.mutate()}>Begin assigned workout</Button>
            <Field label="Workout title" required><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
            <Field label="Workout date" required><Input type="date" value={form.workoutDate} onChange={(event) => setForm({ ...form, workoutDate: event.target.value })} /></Field>
            <Field label="Workout type" required><Select value={form.workoutType} options={workoutTypes} onChange={(value) => setForm({ ...form, workoutType: value })} /></Field>
            <Field label="Start time" helper="Optional"><Input type="time" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} /></Field>
            <Field label="Notes" helper="Optional"><Input value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
            {!strengthLike ? (
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Activity type" required><Input value={form.cardioActivity} onChange={(event) => setForm({ ...form, cardioActivity: event.target.value })} /></Field>
                <Field label="Duration minutes" required><Input type="number" value={form.cardioDurationMinutes} onChange={(event) => setForm({ ...form, cardioDurationMinutes: event.target.value })} /></Field>
                <Field label="Distance km" helper="Optional"><Input type="number" value={form.cardioDistanceKm} onChange={(event) => setForm({ ...form, cardioDistanceKm: event.target.value })} /></Field>
                <Field label="Average heart rate" helper="Optional"><Input type="number" value={form.cardioAverageHeartRate} onChange={(event) => setForm({ ...form, cardioAverageHeartRate: event.target.value })} /></Field>
                <Field label="Calories burned" helper="Optional"><Input type="number" value={form.cardioCaloriesBurned} onChange={(event) => setForm({ ...form, cardioCaloriesBurned: event.target.value })} /></Field>
                <Field label="Intensity" helper="Optional"><Input value={form.cardioIntensity} onChange={(event) => setForm({ ...form, cardioIntensity: event.target.value })} /></Field>
              </div>
            ) : null}
            <Button disabled={!form.title || complete.isPending} onClick={() => complete.mutate()}><Save className="h-4 w-4" /> Submit assigned workout</Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Actual sets</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {strengthLike ? (
              <>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Exercise" required><Select value={draftSet.exerciseId || exercises.data?.exercises?.[0]?.exerciseId || ""} options={(exercises.data?.exercises ?? []).map((exercise: any) => exercise.exerciseId)} labels={(exercises.data?.exercises ?? []).map((exercise: any) => exercise.name)} onChange={(value) => setDraftSet({ ...draftSet, exerciseId: value })} /></Field>
                  <Field label="Reps completed" required><Input type="number" value={draftSet.repsCompleted} onChange={(event) => setDraftSet({ ...draftSet, repsCompleted: Number(event.target.value) })} /></Field>
                  <Field label="Weight kg" required><Input type="number" value={draftSet.weightKg} onChange={(event) => setDraftSet({ ...draftSet, weightKg: Number(event.target.value) })} /></Field>
                  <Field label="RIR" helper="Optional"><Input type="number" value={draftSet.rirActual} onChange={(event) => setDraftSet({ ...draftSet, rirActual: Number(event.target.value) })} /></Field>
                  <Field label="RPE" helper="Optional"><Input type="number" value={draftSet.rpeActual} onChange={(event) => setDraftSet({ ...draftSet, rpeActual: Number(event.target.value) })} /></Field>
                  <Field label="Rest seconds" helper="Optional"><Input type="number" value={draftSet.restTakenSeconds} onChange={(event) => setDraftSet({ ...draftSet, restTakenSeconds: Number(event.target.value) })} /></Field>
                  <Field label="Set notes" helper="Optional"><Input value={draftSet.notes} onChange={(event) => setDraftSet({ ...draftSet, notes: event.target.value })} /></Field>
                  <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={draftSet.isWarmup} onChange={(event) => setDraftSet({ ...draftSet, isWarmup: event.target.checked })} />Warm-up set</label>
                </div>
                <Button variant="secondary" onClick={addSet}><Plus className="h-4 w-4" /> Add set</Button>
              </>
            ) : <p className="text-sm text-zinc-400">Cardio, mobility, and recovery assignments validate from the details panel.</p>}
            <Table>
              <THead><TR><TH>Exercise</TH><TH>Set</TH><TH>Reps</TH><TH>Weight</TH><TH></TH></TR></THead>
              <TBody>{sets.map((set, index) => <TR key={`${set.exerciseId}-${index}`}><TD>{(exercises.data?.exercises ?? []).find((exercise: any) => exercise.exerciseId === set.exerciseId)?.name ?? "Exercise"}</TD><TD>{index + 1}</TD><TD>{set.repsCompleted}</TD><TD>{set.weightKg}</TD><TD><Button size="sm" variant="danger" onClick={() => setSets((current) => current.filter((_, itemIndex) => itemIndex !== index))}><Trash2 className="h-4 w-4" /></Button></TD></TR>)}</TBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function Field({ label, helper, required, children }: { label: string; helper?: string; required?: boolean; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-zinc-200">{label} <span className={required ? "text-xs text-lime-200" : "text-xs text-zinc-500"}>{required ? "Required" : helper ?? "Optional"}</span><span className="mt-2 block">{children}</span></label>;
}

function Select({ value, options, labels, onChange }: { value: string; options: string[]; labels?: string[]; onChange: (value: string) => void }) {
  return <select className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white" value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option, index) => <option key={option} value={option}>{labels?.[index] ?? option}</option>)}</select>;
}
