"use client";

import Link from "next/link";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CalendarDays, ClipboardCheck, FileText, Plus, Save, Target, UserCheck, Users, Utensils } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

type SessionUser = { userId: string; roles?: string[]; subscriptionStatus?: string };
type ClientRelationship = {
  relationshipId: string;
  status: string;
  clientConsent: boolean;
  accessNutrition: boolean;
  accessWorkouts: boolean;
  accessMetrics: boolean;
  planDurationLabel?: string | null;
  nutritionCompliancePct?: number;
  workoutAdherencePct?: number;
  lastClientLogAt?: string | null;
  client: {
    userId: string;
    displayName: string;
    username: string;
    email: string;
    subscriptionStatus: string;
    athleteProfile?: { primaryGoal: string; experienceLevel: string; availableDaysPerWeek: number } | null;
    coachDietPlansReceived?: Array<{ planId: string; title: string; startDate: string; endDate: string; caloriesTarget: number; proteinGTarget: number; completionThresholdPct: number }>;
    workoutSessions?: Array<{ sessionId: string; status: string; startedAt: string }>;
    nutritionLogs?: Array<{ logId: string; loggedAt: string; caloriesLogged: number; proteinLogged: number }>;
    assignedTasks: Array<{ taskId: string; taskType: string; title: string; status: string; dueAt?: string | null }>;
  };
};
type AssignedTask = { taskId: string; taskType: string; title: string; description?: string | null; status: string; dueAt?: string | null; assignedBy?: { displayName: string } };

const blankTask = { clientUserId: "", taskType: "exercise", title: "", description: "", dueAt: "" };
const blankDietPlan = { clientUserId: "", title: "", startDate: new Date().toISOString().slice(0, 10), endDate: "", caloriesTarget: 2500, proteinGTarget: 180, carbsGTarget: "", fatGTarget: "", completionThresholdPct: 90, notes: "", durationLabel: "1 month" };

export default function CoachPage() {
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<{ user: SessionUser; permissions: string[] }>("/api/auth/me") });
  const isCoach = me.data?.user.roles?.includes("coach");
  const isAdmin = me.data?.user.roles?.includes("admin");
  const clients = useQuery({
    queryKey: ["coach-clients"],
    queryFn: () => api<{ clients: ClientRelationship[]; pendingClients: ClientRelationship[]; stats: { clients: number; pendingClients: number; assignedDietPlans: number; assignedWorkoutPlans: number; belowNutritionThreshold: number; completedToday: number; exerciseTasks: number; dietTasks: number; completedTasks: number } }>("/api/coach/clients"),
    enabled: Boolean(isCoach),
  });
  const assigned = useQuery({ queryKey: ["assigned-tasks-all"], queryFn: () => api<any>("/api/assigned-tasks"), enabled: Boolean(me.data && !isCoach && !isAdmin) });
  const [taskModal, setTaskModal] = React.useState(false);
  const [taskForm, setTaskForm] = React.useState(blankTask);
  const [dietModal, setDietModal] = React.useState(false);
  const [dietForm, setDietForm] = React.useState(blankDietPlan);
  const createTask = useMutation({
    mutationFn: () => api("/api/coach/tasks", { method: "POST", body: JSON.stringify(taskForm) }),
    onSuccess: () => {
      setTaskModal(false);
      setTaskForm(blankTask);
      queryClient.invalidateQueries({ queryKey: ["coach-clients"] });
    },
  });
  const createDietPlan = useMutation({
    mutationFn: () => api("/api/coach/diet-plans", {
      method: "POST",
      body: JSON.stringify({
        ...dietForm,
        caloriesTarget: Number(dietForm.caloriesTarget),
        proteinGTarget: Number(dietForm.proteinGTarget),
        carbsGTarget: dietForm.carbsGTarget === "" ? undefined : Number(dietForm.carbsGTarget),
        fatGTarget: dietForm.fatGTarget === "" ? undefined : Number(dietForm.fatGTarget),
        completionThresholdPct: Number(dietForm.completionThresholdPct),
      }),
    }),
    onSuccess: () => {
      setDietModal(false);
      setDietForm(blankDietPlan);
      queryClient.invalidateQueries({ queryKey: ["coach-clients"] });
    },
  });

  if (!isCoach && !isAdmin) {
    return (
      <AppShell>
        <Badge>Coach access</Badge>
        <h1 className="mt-3 text-4xl font-black">My Coach</h1>
        {assigned.data?.premium ? (
          <div className="mt-6 grid gap-4 lg:grid-cols-[0.75fr_1.25fr]">
            <Card>
              <CardHeader><CardTitle>Assigned coach</CardTitle></CardHeader>
              <CardContent>
                {assigned.data.coachRelationship ? (
                  <div>
                    <p className="text-2xl font-black">{assigned.data.coachRelationship.coach.displayName}</p>
                    <p className="mt-1 text-sm text-zinc-400">{assigned.data.coachRelationship.coach.email}</p>
                    <p className="mt-4 text-sm text-zinc-400">Your coach can assign exercise and diet work, then see completion updates as soon as you mark them done.</p>
                  </div>
                ) : (
                  <p className="text-zinc-400">You are premium. An admin still needs to assign your coach.</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Open assignments</CardTitle></CardHeader>
              <CardContent className="grid gap-2">
                {(assigned.data.tasks ?? []).slice(0, 6).map((task: AssignedTask) => (
                  <div key={task.taskId} className="rounded-md border border-white/10 bg-white/5 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{task.title}</p>
                      <Badge>{task.status}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-zinc-400">{task.taskType} - {task.description || "No notes"}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        ) : (
          <PremiumGate />
        )}
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Badge>Coach workspace</Badge>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black">Coach Dashboard</h1>
          <p className="mt-2 text-sm text-zinc-400">Assigned clients, consent flags, nutrition compliance, workout adherence, private notes, and plan windows.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setDietModal(true)}><Target className="h-4 w-4" /> Assign diet plan</Button>
          <Link href="/coach/workout-plans"><Button variant="secondary"><Plus className="h-4 w-4" /> Assign workout plan</Button></Link>
        </div>
      </div>
      {clients.error ? <p className="mt-4 rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{(clients.error as Error).message}</p> : null}
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active clients" value={String(clients.data?.stats.clients ?? 0)} detail="Relationship-backed" icon={Users} />
        <StatCard label="Pending clients" value={String(clients.data?.stats.pendingClients ?? 0)} detail="Awaiting consent/access" icon={AlertTriangle} />
        <StatCard label="Diet plans" value={String(clients.data?.stats.assignedDietPlans ?? 0)} detail="Active assignments" icon={Utensils} />
        <StatCard label="Workout plans" value={String(clients.data?.stats.assignedWorkoutPlans ?? 0)} detail="Assigned tasks" icon={ClipboardCheck} />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Below nutrition" value={String(clients.data?.stats.belowNutritionThreshold ?? 0)} detail="Under plan threshold" icon={AlertTriangle} />
        <StatCard label="Completed today" value={String(clients.data?.stats.completedToday ?? 0)} detail="Workout adherence" icon={UserCheck} />
        <StatCard label="Exercise tasks" value={String(clients.data?.stats.exerciseTasks ?? 0)} detail="Recent assigned" icon={ClipboardCheck} />
        <StatCard label="Completed tasks" value={String(clients.data?.stats.completedTasks ?? 0)} detail="Recent completions" icon={UserCheck} />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Card className="p-4"><AlertTriangle className="h-5 w-5 text-amber-200" /><p className="mt-2 text-sm font-semibold">Alerts</p><p className="mt-1 text-sm text-zinc-400">Missed logs and under-target days appear in client detail.</p></Card>
        <Card className="p-4"><CalendarDays className="h-5 w-5 text-cyan-200" /><p className="mt-2 text-sm font-semibold">Plan duration</p><p className="mt-1 text-sm text-zinc-400">Relationships can store contract and plan windows.</p></Card>
        <Card className="p-4"><FileText className="h-5 w-5 text-lime-200" /><p className="mt-2 text-sm font-semibold">Coach notes</p><p className="mt-1 text-sm text-zinc-400">Private notes stay out of the client view.</p></Card>
      </div>
      <Card className="mt-6">
        <CardHeader><CardTitle>Active clients</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Client</TH><TH>Goal</TH><TH>Current plan</TH><TH>Duration</TH><TH>Nutrition compliance</TH><TH>Workout adherence</TH><TH>Last log</TH><TH>Consent</TH><TH>Detail</TH></TR></THead>
            <TBody>
              {(clients.data?.clients ?? []).map((relationship) => (
                <TR key={relationship.relationshipId}>
                  <TD>{relationship.client.displayName}<span className="block text-xs text-zinc-500">{relationship.client.email}</span><span className="block text-xs text-zinc-500">@{relationship.client.username}</span></TD>
                  <TD>{relationship.client.athleteProfile?.primaryGoal ?? "No goal"}<span className="block text-xs text-zinc-500">{relationship.client.athleteProfile?.experienceLevel ?? "No level"}</span></TD>
                  <TD>{relationship.client.coachDietPlansReceived?.[0]?.title ?? "No active plan"}</TD>
                  <TD>{relationship.planDurationLabel ?? "Duration not set"}</TD>
                  <TD>{relationship.accessNutrition ? `${relationship.nutritionCompliancePct ?? 0}%` : "blocked"}</TD>
                  <TD>{relationship.accessWorkouts ? `${relationship.workoutAdherencePct ?? 0}%` : "blocked"}</TD>
                  <TD>{relationship.lastClientLogAt ? new Date(relationship.lastClientLogAt).toLocaleDateString() : "No recent log"}</TD>
                  <TD>{relationship.clientConsent ? "consented" : "pending"}<span className="block text-xs text-zinc-500">N {relationship.accessNutrition ? "yes" : "no"} / W {relationship.accessWorkouts ? "yes" : "no"} / M {relationship.accessMetrics ? "yes" : "no"}</span></TD>
                  <TD><Link href={`/coach/clients/${relationship.client.userId}`}><Button size="sm" variant="secondary">View Client</Button></Link></TD>
                </TR>
              ))}
              {clients.isLoading ? <TR><TD colSpan={9}>Loading clients...</TD></TR> : null}
              {!clients.isLoading && !(clients.data?.clients ?? []).length ? <TR><TD colSpan={9}>No active clients yet.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={taskModal} onOpenChange={setTaskModal} title="Assign exercise or diet">
        <div className="space-y-4">
          <label className="block text-sm font-medium text-zinc-300">Premium user
            <select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm" value={taskForm.clientUserId} onChange={(event) => setTaskForm({ ...taskForm, clientUserId: event.target.value })}>
              <option value="">Select client</option>
              {(clients.data?.clients ?? []).map((relationship) => <option key={relationship.client.userId} value={relationship.client.userId}>{relationship.client.displayName} - {relationship.client.email}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-zinc-300">Type
            <select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm" value={taskForm.taskType} onChange={(event) => setTaskForm({ ...taskForm, taskType: event.target.value })}>
              <option value="exercise">Exercise</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-zinc-300">Task title <span className="text-xs text-lime-200">Required</span>
            <Input className="mt-2" placeholder="Upper session focus" value={taskForm.title} onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })} />
          </label>
          <label className="block text-sm font-medium text-zinc-300">Instructions <span className="text-xs text-zinc-500">Optional</span>
            <Input className="mt-2" placeholder="Notes, sets, macros, or instructions" value={taskForm.description} onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })} />
          </label>
          <label className="block text-sm font-medium text-zinc-300">Due date <span className="text-xs text-zinc-500">Optional</span>
            <Input className="mt-2" type="date" value={taskForm.dueAt} onChange={(event) => setTaskForm({ ...taskForm, dueAt: event.target.value })} />
          </label>
          {createTask.error ? <p className="text-sm text-red-200">{(createTask.error as Error).message}</p> : null}
          <Button disabled={!taskForm.clientUserId || !taskForm.title || createTask.isPending} onClick={() => createTask.mutate()}><Save className="h-4 w-4" /> Assign</Button>
        </div>
      </Dialog>

      <Dialog open={dietModal} onOpenChange={setDietModal} title="Assign coach diet plan">
        <div className="space-y-4">
          <label className="block text-sm font-medium text-zinc-300">Client <span className="text-xs text-lime-200">Required</span>
            <select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm" value={dietForm.clientUserId} onChange={(event) => setDietForm({ ...dietForm, clientUserId: event.target.value })}>
              <option value="">Select client</option>
              {(clients.data?.clients ?? []).filter((relationship) => relationship.accessNutrition && relationship.clientConsent).map((relationship) => <option key={relationship.client.userId} value={relationship.client.userId}>{relationship.client.displayName} - {relationship.client.email}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-zinc-300">Plan title <span className="text-xs text-lime-200">Required</span>
            <Input className="mt-2" value={dietForm.title} onChange={(event) => setDietForm({ ...dietForm, title: event.target.value })} placeholder="Lean gain training-day plan" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-zinc-300">Start date <span className="text-xs text-lime-200">Required</span><Input className="mt-2" type="date" value={dietForm.startDate} onChange={(event) => setDietForm({ ...dietForm, startDate: event.target.value })} /></label>
            <label className="block text-sm font-medium text-zinc-300">End date <span className="text-xs text-lime-200">Required</span><Input className="mt-2" type="date" value={dietForm.endDate} onChange={(event) => setDietForm({ ...dietForm, endDate: event.target.value })} /></label>
            <label className="block text-sm font-medium text-zinc-300">Daily calorie target (kcal) <span className="text-xs text-lime-200">Required</span><Input className="mt-2" type="number" value={dietForm.caloriesTarget} onChange={(event) => setDietForm({ ...dietForm, caloriesTarget: Number(event.target.value) })} /></label>
            <label className="block text-sm font-medium text-zinc-300">Protein target (grams) <span className="text-xs text-lime-200">Required</span><Input className="mt-2" type="number" value={dietForm.proteinGTarget} onChange={(event) => setDietForm({ ...dietForm, proteinGTarget: Number(event.target.value) })} /></label>
            <label className="block text-sm font-medium text-zinc-300">Carbs target (grams) <span className="text-xs text-zinc-500">Optional</span><Input className="mt-2" type="number" value={dietForm.carbsGTarget} onChange={(event) => setDietForm({ ...dietForm, carbsGTarget: event.target.value })} /></label>
            <label className="block text-sm font-medium text-zinc-300">Fat target (grams) <span className="text-xs text-zinc-500">Optional</span><Input className="mt-2" type="number" value={dietForm.fatGTarget} onChange={(event) => setDietForm({ ...dietForm, fatGTarget: event.target.value })} /></label>
            <label className="block text-sm font-medium text-zinc-300">Minimum completion threshold (%) <span className="text-xs text-lime-200">Required</span><Input className="mt-2" type="number" value={dietForm.completionThresholdPct} onChange={(event) => setDietForm({ ...dietForm, completionThresholdPct: Number(event.target.value) })} /></label>
            <label className="block text-sm font-medium text-zinc-300">Plan duration label <span className="text-xs text-lime-200">Required</span>
              <select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm" value={dietForm.durationLabel} onChange={(event) => setDietForm({ ...dietForm, durationLabel: event.target.value })}>
                <option>1 month</option><option>3 months</option><option>6 months</option><option>custom</option>
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium text-zinc-300">Coach notes <span className="text-xs text-zinc-500">Optional</span>
            <Input className="mt-2" value={dietForm.notes} onChange={(event) => setDietForm({ ...dietForm, notes: event.target.value })} placeholder="Protein priority, timing notes, or food preferences" />
          </label>
          {createDietPlan.error ? <p className="text-sm text-red-200">{(createDietPlan.error as Error).message}</p> : null}
          <Button disabled={!dietForm.clientUserId || !dietForm.title || !dietForm.endDate || createDietPlan.isPending} onClick={() => createDietPlan.mutate()}><Save className="h-4 w-4" /> Assign diet plan</Button>
        </div>
      </Dialog>
    </AppShell>
  );
}

function PremiumGate() {
  return (
    <Card className="mt-6">
      <CardHeader><CardTitle>Premium coaching required</CardTitle></CardHeader>
      <CardContent>
        <p className="text-zinc-400">Premium users get coach assignment, exercise tasks, and diet assignments. Your current access is free.</p>
        <Link href="/subscriptions"><Button className="mt-4">View Plans</Button></Link>
      </CardContent>
    </Card>
  );
}
