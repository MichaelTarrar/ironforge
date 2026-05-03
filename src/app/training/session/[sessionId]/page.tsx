"use client";

import * as React from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, Plus } from "lucide-react";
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
  const selectedExerciseId = exerciseId || exercises.data?.exercises?.[0]?.exerciseId || "";
  const addSet = useMutation({
    mutationFn: () => api(`/api/workouts/sessions/${params.sessionId}/sets`, { method: "POST", body: JSON.stringify({ exerciseId: selectedExerciseId, setNumber, repsCompleted, weightKg, rirActual, rpeActual }) }),
    onSuccess: () => setSetNumber((value) => value + 1),
  });
  const complete = useMutation({
    mutationFn: () => api(`/api/workouts/sessions/${params.sessionId}/complete`, { method: "POST", body: JSON.stringify({ rpeOverall: 8, notes: "Logged from IronForge session UI" }) }),
    onSuccess: () => router.push("/analytics"),
  });
  return (
    <AppShell>
      <Badge>Session logger</Badge>
      <h1 className="mt-3 text-4xl font-black">Workout session</h1>
      <Card className="mt-6 max-w-3xl">
        <CardHeader><CardTitle>Log working set</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <select className="h-10 rounded-md border border-white/10 bg-black/40 px-3 text-sm" value={selectedExerciseId} onChange={(event) => setExerciseId(event.target.value)}>
            {(exercises.data?.exercises ?? []).map((exercise: any) => <option key={exercise.exerciseId} value={exercise.exerciseId}>{exercise.name}</option>)}
          </select>
          <Input type="number" value={setNumber} onChange={(event) => setSetNumber(Number(event.target.value))} placeholder="Set" />
          <Input type="number" value={repsCompleted} onChange={(event) => setReps(Number(event.target.value))} placeholder="Reps" />
          <Input type="number" value={weightKg} onChange={(event) => setWeight(Number(event.target.value))} placeholder="Weight kg" />
          <Input type="number" value={rirActual} onChange={(event) => setRir(Number(event.target.value))} placeholder="RIR" />
          <Input type="number" value={rpeActual} onChange={(event) => setRpe(Number(event.target.value))} placeholder="RPE" />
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
