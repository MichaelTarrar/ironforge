"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Dumbbell, Play } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function TrainingPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const exercises = useQuery({ queryKey: ["exercises"], queryFn: () => api<any>("/api/exercises") });
  const templates = useQuery({ queryKey: ["templates"], queryFn: () => api<any>("/api/mesocycles/templates") });
  const current = useQuery({ queryKey: ["current-meso"], queryFn: () => api<any>("/api/mesocycles/current") });
  const startMeso = useMutation({
    mutationFn: (templateId: string) => api<any>("/api/mesocycles/start", { method: "POST", body: JSON.stringify({ templateId }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["current-meso"] }),
  });
  const startSession = useMutation({
    mutationFn: (payload: any) => api<any>("/api/workouts/sessions/start", { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: (data) => router.push(`/training/session/${data.session.sessionId}`),
  });

  return (
    <AppShell>
      <Badge>Mesocycle control</Badge>
      <h1 className="mt-3 text-4xl font-black">Training</h1>
      <div className="mt-6 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader><CardTitle>Active mesocycle</CardTitle></CardHeader>
          <CardContent>
            {current.data?.mesocycle ? (
              <div>
                <p className="text-2xl font-black">{current.data.mesocycle.template.name}</p>
                <p className="mt-2 text-zinc-400">Week {current.data.mesocycle.currentWeek} of {current.data.mesocycle.totalWeeks}</p>
                <Button className="mt-4" onClick={() => startSession.mutate({ templateId: current.data.mesocycle.templateId, mesocycleWeek: current.data.mesocycle.currentWeek })}>
                  <Play className="h-4 w-4" /> Start session
                </Button>
              </div>
            ) : <p className="text-zinc-400">Start a template to activate progression tracking.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Mesocycle templates</CardTitle></CardHeader>
          <CardContent className="grid gap-3">
            {(templates.data?.templates ?? []).map((template: any) => (
              <div key={template.templateId} className="rounded-md border border-white/10 bg-white/5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold">{template.name}</p>
                    <p className="text-sm text-zinc-400">{template.durationWeeks} weeks · {template.daysPerWeek} days/week · {template.trainingGoal}</p>
                  </div>
                  <Button size="sm" onClick={() => startMeso.mutate(template.templateId)}>Start</Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
      <Card className="mt-4">
        <CardHeader><CardTitle>Exercise library</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Exercise</TH><TH>Muscle</TH><TH>Equipment</TH><TH>Pattern</TH></TR></THead>
            <TBody>
              {(exercises.data?.exercises ?? []).map((exercise: any) => (
                <TR key={exercise.exerciseId}><TD><Dumbbell className="mr-2 inline h-4 w-4 text-lime-200" />{exercise.name}</TD><TD>{exercise.primaryMuscle}</TD><TD>{exercise.equipment}</TD><TD>{exercise.movementPattern}</TD></TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
