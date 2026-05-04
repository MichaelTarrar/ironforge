"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Plus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/client-api";

export default function SessionPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const exercises = useQuery({ queryKey: ["exercises"], queryFn: () => api<any>("/api/exercises") });
  const [exerciseId, setExerciseId] = React.useState("");
  const [setNumber, setSetNumber] = React.useState(1);
  const [repsCompleted, setReps] = React.useState(10);
  const [weightKg, setWeight] = React.useState(60);
  const [rirActual, setRir] = React.useState(2);
  const [rpeActual, setRpe] = React.useState(8);
  const [restTakenSeconds, setRest] = React.useState(120);
  const [isWarmup, setWarmup] = React.useState(false);
  const [notes, setNotes] = React.useState("");
  const selectedExerciseId = exerciseId || exercises.data?.exercises?.[0]?.exerciseId || "";
  const addSet = useMutation({
    mutationFn: () => api(`/api/workouts/sessions/${params.sessionId}/sets`, { method: "POST", body: JSON.stringify({ exerciseId: selectedExerciseId, setNumber, repsCompleted, weightKg, rirActual, rpeActual, restTakenSeconds, isWarmup, notes: notes || undefined }) }),
    onSuccess: () => setSetNumber((value) => value + 1),
  });
  const complete = useMutation({
    mutationFn: () => api(`/api/workouts/sessions/${params.sessionId}/complete`, { method: "POST", body: JSON.stringify({ rpeOverall: 8, notes: "Logged from IronForge session UI" }) }),
    onSuccess: () => router.push(`/training/sessions/${params.sessionId}`),
  });
  return (
    <AppShell>
      <Link href="/training" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Training</Link>
      <Badge>Session logger</Badge>
      <h1 className="mt-3 text-4xl font-black">Workout session</h1>
      <p className="mt-2 text-sm text-zinc-400">Log sets for this in-progress session, then complete it when the work is done.</p>
      <Card className="mt-6 max-w-3xl">
        <CardHeader><CardTitle>Log working set</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium text-zinc-200">Exercise name/select <span className="text-xs text-lime-200">Required</span>
            <select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm" value={selectedExerciseId} onChange={(event) => setExerciseId(event.target.value)}>
              {(exercises.data?.exercises ?? []).map((exercise: any) => <option key={exercise.exerciseId} value={exercise.exerciseId}>{exercise.name}</option>)}
            </select>
          </label>
          <Field label="Set number"><Input type="number" value={setNumber} onChange={(event) => setSetNumber(Number(event.target.value))} /></Field>
          <Field label="Reps completed"><Input type="number" value={repsCompleted} onChange={(event) => setReps(Number(event.target.value))} /></Field>
          <Field label="Weight in kg"><Input type="number" value={weightKg} onChange={(event) => setWeight(Number(event.target.value))} /></Field>
          <Field label="RIR"><Input type="number" value={rirActual} onChange={(event) => setRir(Number(event.target.value))} /></Field>
          <Field label="RPE"><Input type="number" value={rpeActual} onChange={(event) => setRpe(Number(event.target.value))} /></Field>
          <Field label="Rest period in seconds"><Input type="number" value={restTakenSeconds} onChange={(event) => setRest(Number(event.target.value))} /></Field>
          <Field label="Notes"><Input value={notes} onChange={(event) => setNotes(event.target.value)} /></Field>
          <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={isWarmup} onChange={(event) => setWarmup(event.target.checked)} />Warm-up set</label>
          <Button disabled={!selectedExerciseId || addSet.isPending} onClick={() => addSet.mutate()}><Plus className="h-4 w-4" /> Add set</Button>
          <Button variant="secondary" disabled={complete.isPending} onClick={() => complete.mutate()}><CheckCircle2 className="h-4 w-4" /> Complete workout</Button>
        </CardContent>
      </Card>
      <Card className="mt-4 max-w-3xl p-5 text-sm text-zinc-400">
        Completion updates session status, calculates estimated 1RM records, stores adaptive adjustments, and updates muscle-group volume.
      </Card>
    </AppShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-zinc-200">
      {label} <span className="text-xs text-lime-200">Required</span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}
