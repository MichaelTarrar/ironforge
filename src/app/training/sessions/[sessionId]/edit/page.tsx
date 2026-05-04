"use client";

import Link from "next/link";
import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Plus, Save, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { todayIso } from "@/lib/utils";

const workoutTypes = ["strength", "hypertrophy", "cardio", "mobility", "recovery", "conditioning", "sport", "custom", "training"];
const statuses = ["in_progress", "completed", "archived", "cancelled"];
const intensities = ["easy", "moderate", "hard", "max effort"];

type SetRow = {
  setId?: string;
  exerciseId: string;
  setNumber: number;
  repsCompleted: number;
  weightKg: number;
  rirActual: number | "";
  rpeActual: number | "";
  restTakenSeconds: number | "";
  isWarmup: boolean;
  notes: string;
};

export default function EditWorkoutSessionPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const detail = useQuery({ queryKey: ["session", params.sessionId], queryFn: () => api<any>(`/api/workouts/sessions/${params.sessionId}`) });
  const exercises = useQuery({ queryKey: ["exercises"], queryFn: () => api<any>("/api/exercises") });
  const [form, setForm] = React.useState({
    title: "",
    workoutDate: todayIso(),
    workoutType: "strength",
    status: "completed",
    startTime: "",
    durationMinutes: "",
    notes: "",
    cardioActivity: "",
    cardioDurationMinutes: "",
    cardioDistanceKm: "",
    cardioAverageHeartRate: "",
    cardioCaloriesBurned: "",
    cardioIntensity: "moderate",
  });
  const [sets, setSets] = React.useState<SetRow[]>([]);
  const [loadedSessionId, setLoadedSessionId] = React.useState("");
  const session = detail.data?.session;
  const firstExerciseId = exercises.data?.exercises?.[0]?.exerciseId ?? "";

  React.useEffect(() => {
    if (!session || loadedSessionId === session.sessionId) return;
    setLoadedSessionId(session.sessionId);
    setForm({
      title: session.title ?? session.dayTemplate?.dayLabel ?? session.template?.name ?? "Workout session",
      workoutDate: (session.workoutDate ?? session.startedAt ?? todayIso()).slice(0, 10),
      workoutType: session.workoutType ?? session.sessionType ?? "training",
      status: session.status ?? "completed",
      startTime: session.startTime ?? "",
      durationMinutes: session.durationSeconds ? String(Math.round(session.durationSeconds / 60)) : "",
      notes: session.notes ?? "",
      cardioActivity: session.cardioActivity ?? "",
      cardioDurationMinutes: session.cardioDurationMinutes ? String(session.cardioDurationMinutes) : "",
      cardioDistanceKm: session.cardioDistanceKm ? String(session.cardioDistanceKm) : "",
      cardioAverageHeartRate: session.cardioAverageHeartRate ? String(session.cardioAverageHeartRate) : "",
      cardioCaloriesBurned: session.cardioCaloriesBurned ? String(session.cardioCaloriesBurned) : "",
      cardioIntensity: session.cardioIntensity ?? "moderate",
    });
    setSets((session.sets ?? []).map((set: any) => ({
      setId: set.setId,
      exerciseId: set.exerciseId,
      setNumber: set.setNumber,
      repsCompleted: set.repsCompleted,
      weightKg: set.weightKg,
      rirActual: set.rirActual ?? "",
      rpeActual: set.rpeActual ?? "",
      restTakenSeconds: set.restTakenSeconds ?? "",
      isWarmup: set.isWarmup ?? false,
      notes: set.notes ?? "",
    })));
  }, [loadedSessionId, session]);

  const save = useMutation({
    mutationFn: async () => {
      await api(`/api/workouts/sessions/${params.sessionId}`, {
        method: "PATCH",
        body: JSON.stringify({
          ...form,
          durationSeconds: form.durationMinutes ? Number(form.durationMinutes) * 60 : undefined,
          cardioDurationMinutes: form.cardioDurationMinutes ? Number(form.cardioDurationMinutes) : undefined,
          cardioDistanceKm: form.cardioDistanceKm ? Number(form.cardioDistanceKm) : undefined,
          cardioAverageHeartRate: form.cardioAverageHeartRate ? Number(form.cardioAverageHeartRate) : undefined,
          cardioCaloriesBurned: form.cardioCaloriesBurned ? Number(form.cardioCaloriesBurned) : undefined,
        }),
      });
      for (const row of sets) {
        const payload = {
          exerciseId: row.exerciseId,
          setNumber: Number(row.setNumber),
          repsCompleted: Number(row.repsCompleted),
          weightKg: Number(row.weightKg),
          rirActual: row.rirActual === "" ? undefined : Number(row.rirActual),
          rpeActual: row.rpeActual === "" ? undefined : Number(row.rpeActual),
          restTakenSeconds: row.restTakenSeconds === "" ? undefined : Number(row.restTakenSeconds),
          isWarmup: row.isWarmup,
          notes: row.notes || undefined,
        };
        if (row.setId) await api(`/api/workouts/sets/${row.setId}`, { method: "PATCH", body: JSON.stringify(payload) });
        else await api(`/api/workouts/sessions/${params.sessionId}/sets`, { method: "POST", body: JSON.stringify(payload) });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["session", params.sessionId] });
      queryClient.invalidateQueries({ queryKey: ["workout-history"] });
      router.push(`/training/sessions/${params.sessionId}`);
    },
  });
  const deleteSet = useMutation({
    mutationFn: (setId: string) => api(`/api/workouts/sets/${setId}`, { method: "DELETE" }),
    onSuccess: (_data, setId) => {
      queryClient.invalidateQueries({ queryKey: ["session", params.sessionId] });
      setSets((current) => current.filter((row) => row.setId !== setId));
    },
  });

  function updateSet(index: number, update: Partial<SetRow>) {
    setSets((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, ...update } : row));
  }

  function addSet() {
    if (!firstExerciseId) return;
    setSets((current) => [...current, {
      exerciseId: firstExerciseId,
      setNumber: current.length + 1,
      repsCompleted: 10,
      weightKg: 0,
      rirActual: "",
      rpeActual: "",
      restTakenSeconds: "",
      isWarmup: false,
      notes: "",
    }]);
  }

  function removeSet(row: SetRow, index: number) {
    if (row.setId) {
      if (confirm("Delete this set?")) deleteSet.mutate(row.setId);
      return;
    }
    setSets((current) => current.filter((_, rowIndex) => rowIndex !== index));
  }

  return (
    <AppShell>
      <Link href="/training" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Training</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge>Edit workout</Badge>
          <h1 className="mt-3 text-4xl font-black">Edit Workout</h1>
          <p className="mt-2 text-sm text-zinc-400">Update session details, cardio fields, and strength sets without modifying mesocycle templates.</p>
        </div>
        <Link href={`/training/sessions/${params.sessionId}`}><Button variant="secondary">View Details</Button></Link>
      </div>

      {detail.isLoading ? <p className="mt-6 text-sm text-zinc-400">Loading workout...</p> : null}
      {detail.error ? <p className="mt-6 rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{(detail.error as Error).message}</p> : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <Card>
          <CardHeader><CardTitle>Session details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Field label="Workout title" required><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
            <Field label="Workout date" required><Input type="date" value={form.workoutDate} onChange={(event) => setForm({ ...form, workoutDate: event.target.value })} /></Field>
            <Field label="Workout type" required><Select value={form.workoutType} options={workoutTypes} onChange={(value) => setForm({ ...form, workoutType: value })} /></Field>
            <Field label="Status" required><Select value={form.status} options={statuses} onChange={(value) => setForm({ ...form, status: value })} /></Field>
            <Field label="Start time" helper="Optional"><Input type="time" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} /></Field>
            <Field label="Duration in minutes" helper="Optional"><Input type="number" min={0} value={form.durationMinutes} onChange={(event) => setForm({ ...form, durationMinutes: event.target.value })} /></Field>
            <Field label="Notes" helper="Optional"><Input value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Strength sets</CardTitle></CardHeader>
          <CardContent className="space-y-4 overflow-x-auto">
            <Table>
              <THead><TR><TH>Exercise</TH><TH>Set</TH><TH>Reps</TH><TH>Weight (kg)</TH><TH>RIR</TH><TH>RPE</TH><TH>Rest (sec)</TH><TH>Warm-up</TH><TH>Notes</TH><TH></TH></TR></THead>
              <TBody>
                {sets.map((row, index) => (
                  <TR key={row.setId ?? `new-${index}`}>
                    <TD><Select value={row.exerciseId} options={(exercises.data?.exercises ?? []).map((exercise: any) => exercise.exerciseId)} labels={(exercises.data?.exercises ?? []).map((exercise: any) => exercise.name)} onChange={(value) => updateSet(index, { exerciseId: value })} /></TD>
                    <TD><Input className="w-20" type="number" min={1} value={row.setNumber} onChange={(event) => updateSet(index, { setNumber: Number(event.target.value) })} /></TD>
                    <TD><Input className="w-20" type="number" min={1} value={row.repsCompleted} onChange={(event) => updateSet(index, { repsCompleted: Number(event.target.value) })} /></TD>
                    <TD><Input className="w-24" type="number" min={0} value={row.weightKg} onChange={(event) => updateSet(index, { weightKg: Number(event.target.value) })} /></TD>
                    <TD><Input className="w-20" type="number" min={0} value={row.rirActual} onChange={(event) => updateSet(index, { rirActual: event.target.value === "" ? "" : Number(event.target.value) })} /></TD>
                    <TD><Input className="w-20" type="number" min={1} value={row.rpeActual} onChange={(event) => updateSet(index, { rpeActual: event.target.value === "" ? "" : Number(event.target.value) })} /></TD>
                    <TD><Input className="w-24" type="number" min={0} value={row.restTakenSeconds} onChange={(event) => updateSet(index, { restTakenSeconds: event.target.value === "" ? "" : Number(event.target.value) })} /></TD>
                    <TD><input type="checkbox" checked={row.isWarmup} onChange={(event) => updateSet(index, { isWarmup: event.target.checked })} /></TD>
                    <TD><Input className="w-40" value={row.notes} onChange={(event) => updateSet(index, { notes: event.target.value })} /></TD>
                    <TD><Button size="sm" variant="danger" onClick={() => removeSet(row, index)}><Trash2 className="h-4 w-4" /></Button></TD>
                  </TR>
                ))}
                {!sets.length ? <TR><TD colSpan={10}>No strength sets on this session.</TD></TR> : null}
              </TBody>
            </Table>
            <Button variant="secondary" onClick={addSet} disabled={!firstExerciseId}><Plus className="h-4 w-4" /> Add set</Button>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader><CardTitle>Cardio details</CardTitle></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Field label="Activity" helper="Optional"><Input value={form.cardioActivity} onChange={(event) => setForm({ ...form, cardioActivity: event.target.value })} /></Field>
          <Field label="Duration in minutes" helper="Optional"><Input type="number" min={0} value={form.cardioDurationMinutes} onChange={(event) => setForm({ ...form, cardioDurationMinutes: event.target.value })} /></Field>
          <Field label="Distance in km" helper="Optional"><Input type="number" min={0} value={form.cardioDistanceKm} onChange={(event) => setForm({ ...form, cardioDistanceKm: event.target.value })} /></Field>
          <Field label="Average heart rate" helper="Optional"><Input type="number" min={0} value={form.cardioAverageHeartRate} onChange={(event) => setForm({ ...form, cardioAverageHeartRate: event.target.value })} /></Field>
          <Field label="Calories burned" helper="Optional"><Input type="number" min={0} value={form.cardioCaloriesBurned} onChange={(event) => setForm({ ...form, cardioCaloriesBurned: event.target.value })} /></Field>
          <Field label="Intensity" helper="Optional"><Select value={form.cardioIntensity} options={intensities} onChange={(value) => setForm({ ...form, cardioIntensity: value })} /></Field>
        </CardContent>
      </Card>

      {save.error ? <p className="mt-4 rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{(save.error as Error).message}</p> : null}
      <Button className="mt-4" disabled={!form.title || save.isPending} onClick={() => save.mutate()}><Save className="h-4 w-4" /> {save.isPending ? "Saving..." : "Save workout"}</Button>
      {save.isSuccess ? <p className="mt-3 text-sm text-lime-200"><CheckCircle2 className="mr-1 inline h-4 w-4" /> Workout saved.</p> : null}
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
    <select className="h-10 min-w-36 rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white" value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((option, index) => <option key={option} value={option}>{labels?.[index] ?? option}</option>)}
    </select>
  );
}
