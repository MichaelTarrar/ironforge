"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Save } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/client-api";

export default function EditCoachWorkoutPlanPage() {
  const params = useParams<{ planId: string }>();
  const router = useRouter();
  const detail = useQuery({ queryKey: ["coach-workout-plan", params.planId], queryFn: () => api<any>(`/api/coach/workout-plans/${params.planId}`) });
  const plan = detail.data?.plan;
  const [form, setForm] = React.useState<any>(null);
  React.useEffect(() => {
    if (plan && !form) {
      setForm({
        title: plan.title,
        description: plan.description ?? "",
        assignedDate: plan.assignedDate?.slice(0, 10),
        dueDate: plan.dueDate?.slice(0, 10) ?? "",
        workoutType: plan.workoutType,
        completionRule: plan.completionRule,
        status: plan.status,
        notes: plan.notes ?? "",
        exercises: plan.exercises?.map((item: any) => ({ ...item })) ?? [],
        cardioItems: plan.cardioItems?.map((item: any) => ({ ...item })) ?? [],
      });
    }
  }, [plan, form]);
  const save = useMutation({
    mutationFn: () => api(`/api/coach/workout-plans/${params.planId}`, {
      method: "PATCH",
      body: JSON.stringify({
        ...form,
        dueDate: form.dueDate || null,
        exercises: form.exercises?.map((item: any) => ({
          exerciseId: item.exerciseId,
          exerciseName: item.exerciseName,
          setsRequired: Number(item.setsRequired),
          repsTarget: item.repsTarget ? Number(item.repsTarget) : undefined,
          repsMin: item.repsMin ? Number(item.repsMin) : undefined,
          repsMax: item.repsMax ? Number(item.repsMax) : undefined,
          weightTargetKg: item.weightTargetKg ? Number(item.weightTargetKg) : undefined,
          rirTarget: item.rirTarget ? Number(item.rirTarget) : undefined,
          rpeTarget: item.rpeTarget ? Number(item.rpeTarget) : undefined,
          restSecondsTarget: item.restSecondsTarget ? Number(item.restSecondsTarget) : undefined,
          warmupAllowed: item.warmupAllowed ?? true,
          notes: item.notes || undefined,
        })),
        cardioItems: form.cardioItems?.map((item: any) => ({
          activityType: item.activityType,
          durationTargetMinutes: Number(item.durationTargetMinutes),
          distanceTargetKm: item.distanceTargetKm ? Number(item.distanceTargetKm) : undefined,
          intensityTarget: item.intensityTarget || undefined,
          caloriesBurnedTarget: item.caloriesBurnedTarget ? Number(item.caloriesBurnedTarget) : undefined,
          averageHeartRateTarget: item.averageHeartRateTarget ? Number(item.averageHeartRateTarget) : undefined,
          notes: item.notes || undefined,
        })),
      }),
    }),
    onSuccess: () => router.push(`/coach/workout-plans/${params.planId}`),
  });
  if (!form) return <AppShell><p className="text-zinc-400">Loading workout plan...</p></AppShell>;
  return (
    <AppShell>
      <Link href={`/coach/workout-plans/${params.planId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Plan</Link>
      <Badge className="mt-5">Edit workout plan</Badge>
      <h1 className="mt-3 text-4xl font-black">Edit Workout Plan</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle>Assignment details</CardTitle></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="Title" required><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
          <Field label="Status" required><Select value={form.status} options={["assigned", "in_progress", "completed", "missed", "cancelled"]} onChange={(value) => setForm({ ...form, status: value })} /></Field>
          <Field label="Description" helper="Optional"><Input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
          <Field label="Notes" helper="Optional"><Input value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
          <Field label="Assigned date" required><Input type="date" value={form.assignedDate} onChange={(event) => setForm({ ...form, assignedDate: event.target.value })} /></Field>
          <Field label="Due date" helper="Optional"><Input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></Field>
          <Field label="Workout type" required><Select value={form.workoutType} options={["strength", "hypertrophy", "cardio", "mobility", "recovery", "conditioning", "sport", "custom"]} onChange={(value) => setForm({ ...form, workoutType: value })} /></Field>
          <Field label="Completion rule" required><Select value={form.completionRule} options={["exact_match", "minimum_sets", "minimum_duration", "minimum_distance", "manual_review"]} onChange={(value) => setForm({ ...form, completionRule: value })} /></Field>
        </CardContent>
      </Card>
      {(form.exercises ?? []).map((item: any, index: number) => (
        <Card className="mt-4" key={item.itemId ?? index}>
          <CardHeader><CardTitle>Exercise prescription</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <Field label="Exercise name" required><Input value={item.exerciseName} onChange={(event) => updateExercise(index, "exerciseName", event.target.value)} /></Field>
            <Field label="Sets required" required><Input type="number" value={item.setsRequired} onChange={(event) => updateExercise(index, "setsRequired", event.target.value)} /></Field>
            <Field label="Reps target" required><Input type="number" value={item.repsTarget ?? ""} onChange={(event) => updateExercise(index, "repsTarget", event.target.value)} /></Field>
            <Field label="Weight target kg" helper="Optional"><Input type="number" value={item.weightTargetKg ?? ""} onChange={(event) => updateExercise(index, "weightTargetKg", event.target.value)} /></Field>
            <Field label="RIR target" helper="Optional"><Input type="number" value={item.rirTarget ?? ""} onChange={(event) => updateExercise(index, "rirTarget", event.target.value)} /></Field>
            <Field label="RPE target" helper="Optional"><Input type="number" value={item.rpeTarget ?? ""} onChange={(event) => updateExercise(index, "rpeTarget", event.target.value)} /></Field>
          </CardContent>
        </Card>
      ))}
      {(form.cardioItems ?? []).map((item: any, index: number) => (
        <Card className="mt-4" key={item.cardioId ?? index}>
          <CardHeader><CardTitle>Cardio / mobility prescription</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <Field label="Activity" required><Input value={item.activityType} onChange={(event) => updateCardio(index, "activityType", event.target.value)} /></Field>
            <Field label="Duration minutes" required><Input type="number" value={item.durationTargetMinutes} onChange={(event) => updateCardio(index, "durationTargetMinutes", event.target.value)} /></Field>
            <Field label="Distance km" helper="Optional"><Input type="number" value={item.distanceTargetKm ?? ""} onChange={(event) => updateCardio(index, "distanceTargetKm", event.target.value)} /></Field>
          </CardContent>
        </Card>
      ))}
      {save.error ? <p className="mt-4 rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{(save.error as Error).message}</p> : null}
      <Button className="mt-4" disabled={save.isPending} onClick={() => save.mutate()}><Save className="h-4 w-4" /> Save workout plan</Button>
    </AppShell>
  );

  function updateExercise(index: number, key: string, value: string) {
    setForm((current: any) => ({ ...current, exercises: current.exercises.map((item: any, itemIndex: number) => itemIndex === index ? { ...item, [key]: value } : item) }));
  }

  function updateCardio(index: number, key: string, value: string) {
    setForm((current: any) => ({ ...current, cardioItems: current.cardioItems.map((item: any, itemIndex: number) => itemIndex === index ? { ...item, [key]: value } : item) }));
  }
}

function Field({ label, helper, required, children }: { label: string; helper?: string; required?: boolean; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-zinc-200">{label} <span className={required ? "text-xs text-lime-200" : "text-xs text-zinc-500"}>{required ? "Required" : helper ?? "Optional"}</span><span className="mt-2 block">{children}</span></label>;
}

function Select({ value, options, onChange }: { value: string; options: string[]; onChange: (value: string) => void }) {
  return <select className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white" value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select>;
}
