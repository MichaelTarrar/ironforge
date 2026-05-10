"use client";

import Link from "next/link";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bike, ClipboardCheck, Dumbbell, Eye, Pause, Pencil, Play, RotateCcw, Square, Trash2, Trophy } from "lucide-react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { roleHomePath } from "@/lib/access-control";

export default function TrainingPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<any>("/api/auth/me") });
  const [pendingTemplate, setPendingTemplate] = React.useState<any>(null);
  const exercises = useQuery({ queryKey: ["exercises"], queryFn: () => api<any>("/api/exercises") });
  const templates = useQuery({ queryKey: ["templates"], queryFn: () => api<any>("/api/mesocycles/templates") });
  const current = useQuery({ queryKey: ["current-meso"], queryFn: () => api<any>("/api/mesocycles/current") });
  const history = useQuery({ queryKey: ["meso-history"], queryFn: () => api<any>("/api/mesocycles/history") });
  const sessions = useQuery({ queryKey: ["workout-history"], queryFn: () => api<any>("/api/workouts/history") });
  const assignedTraining = useQuery({ queryKey: ["assigned-training"], queryFn: () => api<any>("/api/training/assigned") });
  const startMeso = useMutation({
    mutationFn: ({ templateId, actionOnActive }: { templateId: string; actionOnActive?: string }) => api<any>("/api/mesocycles/start", { method: "POST", body: JSON.stringify({ templateId, actionOnActive }) }),
    onSuccess: () => {
      setPendingTemplate(null);
      queryClient.invalidateQueries({ queryKey: ["current-meso"] });
      queryClient.invalidateQueries({ queryKey: ["meso-history"] });
    },
  });
  const updateMeso = useMutation({
    mutationFn: ({ userMesoId, status }: { userMesoId: string; status: string }) => api(`/api/mesocycles/${userMesoId}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["current-meso"] });
      queryClient.invalidateQueries({ queryKey: ["meso-history"] });
    },
  });
  const startSession = useMutation({
    mutationFn: (payload: any) => api<any>("/api/workouts/sessions/start", { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: (data) => router.push(`/training/session/${data.session.sessionId}`),
  });
  const deleteSession = useMutation({
    mutationFn: (sessionId: string) => api(`/api/workouts/sessions/${sessionId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workout-history"] }),
  });
  const roles = me.data?.user?.roles ?? [];
  const isManagement = roles.includes("admin") || roles.includes("coach");

  if (isManagement) {
    return (
      <AppShell>
        <Badge>Manager account</Badge>
        <h1 className="mt-3 text-4xl font-black">Training</h1>
        <p className="mt-3 text-sm text-zinc-300">Coach/admin accounts cannot log personal training in Option B. Use a separate athlete account for self-tracking.</p>
        <Link href={roleHomePath(me.data?.user)}><Button className="mt-4">Go to manager workspace</Button></Link>
      </AppShell>
    );
  }

  function requestStart(template: any) {
    if (current.data?.mesocycle) setPendingTemplate(template);
    else startMeso.mutate({ templateId: template.templateId });
  }

  return (
    <AppShell>
      <Badge>Training control</Badge>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black">Training</h1>
          <p className="mt-2 text-sm text-zinc-400">Start mesocycle workouts, standalone lifts, cardio sessions, or mobility/recovery work.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/training/new"><Button><Dumbbell className="h-4 w-4" /> Start standalone workout</Button></Link>
          <Link href="/training/assigned"><Button variant="secondary"><ClipboardCheck className="h-4 w-4" /> Assigned Training</Button></Link>
          <Link href="/training/new?type=cardio"><Button variant="secondary"><Bike className="h-4 w-4" /> Start cardio session</Button></Link>
          <Link href="/training/new?type=mobility"><Button variant="secondary"><RotateCcw className="h-4 w-4" /> Mobility / recovery</Button></Link>
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader><CardTitle>Coach-assigned training</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(assignedTraining.data?.plans ?? []).slice(0, 3).map((plan: any) => (
            <div key={plan.planId} className="rounded-md border border-white/10 bg-white/5 p-4">
              <div className="flex items-center justify-between gap-2"><p className="font-semibold text-white">{plan.title}</p><Badge>{plan.status}</Badge></div>
              <p className="mt-1 text-xs text-zinc-500">{plan.workoutType} - {plan.dueDate ? `due ${new Date(plan.dueDate).toLocaleDateString()}` : "open due date"}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`/training/assigned/${plan.planId}`}><Button size="sm" variant="secondary">View</Button></Link>
                <Link href={`/training/assigned/${plan.planId}/start`}><Button size="sm">Start</Button></Link>
              </div>
            </div>
          ))}
          {!assignedTraining.isLoading && !(assignedTraining.data?.plans ?? []).length ? <p className="text-sm text-zinc-400">No assigned workouts from your coach yet.</p> : null}
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader><CardTitle>Current mesocycle</CardTitle></CardHeader>
          <CardContent>
            {current.data?.mesocycle ? (
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-2xl font-black">{current.data.mesocycle.template.name}</p>
                  <Badge>Current</Badge><Badge>Active</Badge>
                </div>
                <p className="mt-2 text-zinc-400">Week {current.data.mesocycle.currentWeek} of {current.data.mesocycle.totalWeeks}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button onClick={() => startSession.mutate({ templateId: current.data.mesocycle.templateId, mesocycleWeek: current.data.mesocycle.currentWeek, title: current.data.mesocycle.template.name, workoutType: "hypertrophy" })}>
                    <Play className="h-4 w-4" /> Start mesocycle workout
                  </Button>
                  <Button variant="secondary" onClick={() => updateMeso.mutate({ userMesoId: current.data.mesocycle.userMesoId, status: "paused" })}><Pause className="h-4 w-4" /> Pause</Button>
                  <Button variant="secondary" onClick={() => updateMeso.mutate({ userMesoId: current.data.mesocycle.userMesoId, status: "completed" })}><Trophy className="h-4 w-4" /> Complete</Button>
                  <Button variant="danger" onClick={() => updateMeso.mutate({ userMesoId: current.data.mesocycle.userMesoId, status: "cancelled" })}><Square className="h-4 w-4" /> Cancel</Button>
                </div>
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
                    <p className="font-bold">{template.name} {template.isPremium ? <Badge className="ml-2">Premium</Badge> : <Badge className="ml-2">Free</Badge>}</p>
                    <p className="text-sm text-zinc-400">{template.durationWeeks} weeks - {template.daysPerWeek} days/week - {template.trainingGoal}</p>
                  </div>
                  <Button size="sm" onClick={() => requestStart(template)}>Start</Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader><CardTitle>Mesocycle history</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {(["paused", "completed", "cancelled", "archived"] as const).flatMap((status) => (history.data?.[status] ?? []).map((meso: any) => (
            <div key={meso.userMesoId} className="rounded-md border border-white/10 bg-white/5 p-4">
              <div className="flex items-center justify-between gap-2"><p className="font-semibold">{meso.template.name}</p><Badge>{status === "archived" ? "Old cycle" : status}</Badge></div>
              <p className="mt-1 text-xs text-zinc-500">Started {new Date(meso.startDate).toLocaleDateString()}</p>
              <div className="mt-3 flex gap-2">
                {status === "paused" ? <Button size="sm" onClick={() => updateMeso.mutate({ userMesoId: meso.userMesoId, status: "active" })}>Resume</Button> : null}
                {status !== "archived" ? <Button size="sm" variant="secondary" onClick={() => updateMeso.mutate({ userMesoId: meso.userMesoId, status: "archived" })}>Archive</Button> : null}
              </div>
            </div>
          )))}
          {!history.data?.mesocycles?.length ? <p className="text-sm text-zinc-400">No previous mesocycles yet.</p> : null}
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader><CardTitle>Workout history</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Workout</TH><TH>Type</TH><TH>Date/time</TH><TH>Status</TH><TH>Sets</TH><TH>Actions</TH></TR></THead>
            <TBody>
              {(sessions.data?.sessions ?? []).map((session: any) => (
                <TR key={session.sessionId}>
                  <TD>{session.title ?? session.dayTemplate?.dayLabel ?? session.template?.name ?? "Workout session"}</TD>
                  <TD><Badge>{session.workoutType ?? session.sessionType}</Badge></TD>
                  <TD>{new Date(session.workoutDate ?? session.startedAt).toLocaleDateString()}</TD>
                  <TD><Badge>{session.status}</Badge></TD>
                  <TD>{session.sets?.length ?? 0}</TD>
                  <TD>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/training/sessions/${session.sessionId}`}><Button size="sm" variant="secondary"><Eye className="h-4 w-4" /> View Details</Button></Link>
                      <Link href={`/training/sessions/${session.sessionId}/edit`}><Button size="sm" variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link>
                      <Button size="sm" variant="danger" disabled={deleteSession.isPending} onClick={() => confirm("Delete this workout session?") && deleteSession.mutate(session.sessionId)}><Trash2 className="h-4 w-4" /> Delete</Button>
                    </div>
                  </TD>
                </TR>
              ))}
              {sessions.isLoading ? <TR><TD colSpan={6}>Loading workout history...</TD></TR> : null}
              {!sessions.isLoading && !(sessions.data?.sessions ?? []).length ? <TR><TD colSpan={6}>No workout history yet. Start a standalone workout or mesocycle session.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader><CardTitle>Exercise library</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Exercise</TH><TH>Muscle</TH><TH>Equipment</TH><TH>Pattern</TH><TH>Access</TH></TR></THead>
            <TBody>
              {(exercises.data?.exercises ?? []).slice(0, 12).map((exercise: any) => (
                <TR key={exercise.exerciseId}><TD><Dumbbell className="mr-2 inline h-4 w-4 text-lime-200" />{exercise.name}</TD><TD>{exercise.primaryMuscle}</TD><TD>{exercise.equipment}</TD><TD>{exercise.movementPattern}</TD><TD>{exercise.isPremium ? <Badge>Premium</Badge> : <Badge>Free</Badge>}</TD></TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(pendingTemplate)} onOpenChange={(open) => !open && setPendingTemplate(null)} title="Active mesocycle already exists">
        <div className="space-y-4">
          <p className="text-sm leading-6 text-zinc-300">You already have an active mesocycle. What do you want to do before starting <b>{pendingTemplate?.name}</b>?</p>
          <div className="grid gap-2">
            <Button onClick={() => startMeso.mutate({ templateId: pendingTemplate.templateId, actionOnActive: "pause" })}>Pause current and start new</Button>
            <Button variant="secondary" onClick={() => startMeso.mutate({ templateId: pendingTemplate.templateId, actionOnActive: "complete" })}>Complete current and start new</Button>
            <Button variant="danger" onClick={() => startMeso.mutate({ templateId: pendingTemplate.templateId, actionOnActive: "cancel" })}>Cancel current and start new</Button>
            <Button variant="ghost" onClick={() => setPendingTemplate(null)}>Keep current and do not start new</Button>
          </div>
          {startMeso.error ? <p className="text-sm text-red-200">{(startMeso.error as Error).message}</p> : null}
        </div>
      </Dialog>
    </AppShell>
  );
}
