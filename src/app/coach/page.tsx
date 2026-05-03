"use client";

import Link from "next/link";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, Plus, Save, UserCheck, Users, Utensils } from "lucide-react";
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
  accessNutrition: boolean;
  accessWorkouts: boolean;
  accessMetrics: boolean;
  client: {
    userId: string;
    displayName: string;
    username: string;
    email: string;
    subscriptionStatus: string;
    assignedTasks: Array<{ taskId: string; taskType: string; title: string; status: string; dueAt?: string | null }>;
  };
};
type AssignedTask = { taskId: string; taskType: string; title: string; description?: string | null; status: string; dueAt?: string | null; assignedBy?: { displayName: string } };

const blankTask = { clientUserId: "", taskType: "exercise", title: "", description: "", dueAt: "" };

export default function CoachPage() {
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<{ user: SessionUser; permissions: string[] }>("/api/auth/me") });
  const isCoach = me.data?.user.roles?.includes("coach");
  const isAdmin = me.data?.user.roles?.includes("admin");
  const clients = useQuery({
    queryKey: ["coach-clients"],
    queryFn: () => api<{ clients: ClientRelationship[]; stats: { clients: number; exerciseTasks: number; dietTasks: number; completedTasks: number } }>("/api/coach/clients"),
    enabled: Boolean(isCoach),
  });
  const assigned = useQuery({ queryKey: ["assigned-tasks-all"], queryFn: () => api<any>("/api/assigned-tasks"), enabled: Boolean(me.data && !isCoach && !isAdmin) });
  const [taskModal, setTaskModal] = React.useState(false);
  const [taskForm, setTaskForm] = React.useState(blankTask);
  const createTask = useMutation({
    mutationFn: () => api("/api/coach/tasks", { method: "POST", body: JSON.stringify(taskForm) }),
    onSuccess: () => {
      setTaskModal(false);
      setTaskForm(blankTask);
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
          <PremiumGate latestStatus={assigned.data?.latestRequest?.status} />
        )}
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Badge>Coach workspace</Badge>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black">Coach</h1>
          <p className="mt-2 text-sm text-zinc-400">Assigned premium users, consent flags, and exercise/diet tasks.</p>
        </div>
        <Button variant="secondary" onClick={() => setTaskModal(true)}><Plus className="h-4 w-4" /> Assign task</Button>
      </div>
      {clients.error ? <p className="mt-4 rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{(clients.error as Error).message}</p> : null}
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Clients" value={String(clients.data?.stats.clients ?? 0)} detail="Active assignments" icon={Users} />
        <StatCard label="Exercise tasks" value={String(clients.data?.stats.exerciseTasks ?? 0)} detail="Recent assigned" icon={ClipboardCheck} />
        <StatCard label="Diet tasks" value={String(clients.data?.stats.dietTasks ?? 0)} detail="Recent assigned" icon={Utensils} />
        <StatCard label="Completed" value={String(clients.data?.stats.completedTasks ?? 0)} detail="Recent completions" icon={UserCheck} />
      </div>
      <Card className="mt-6">
        <CardHeader><CardTitle>Assigned users</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Client</TH><TH>Status</TH><TH>Nutrition</TH><TH>Workouts</TH><TH>Metrics</TH><TH>Latest tasks</TH></TR></THead>
            <TBody>
              {(clients.data?.clients ?? []).map((relationship) => (
                <TR key={relationship.relationshipId}>
                  <TD>{relationship.client.displayName}<span className="block text-xs text-zinc-500">{relationship.client.email}</span></TD>
                  <TD><Badge>{relationship.status}</Badge></TD>
                  <TD>{relationship.accessNutrition ? "yes" : "blocked"}</TD>
                  <TD>{relationship.accessWorkouts ? "yes" : "blocked"}</TD>
                  <TD>{relationship.accessMetrics ? "yes" : "blocked"}</TD>
                  <TD>{relationship.client.assignedTasks.slice(0, 2).map((task) => `${task.title} (${task.status})`).join(", ") || "none"}</TD>
                </TR>
              ))}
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
              <option value="diet">Diet</option>
            </select>
          </label>
          <Input placeholder="Title" value={taskForm.title} onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })} />
          <Input placeholder="Notes, sets, macros, or instructions" value={taskForm.description} onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })} />
          <Input type="date" value={taskForm.dueAt} onChange={(event) => setTaskForm({ ...taskForm, dueAt: event.target.value })} />
          {createTask.error ? <p className="text-sm text-red-200">{(createTask.error as Error).message}</p> : null}
          <Button disabled={!taskForm.clientUserId || !taskForm.title || createTask.isPending} onClick={() => createTask.mutate()}><Save className="h-4 w-4" /> Assign</Button>
        </div>
      </Dialog>
    </AppShell>
  );
}

function PremiumGate({ latestStatus }: { latestStatus?: string }) {
  return (
    <Card className="mt-6">
      <CardHeader><CardTitle>Premium coaching required</CardTitle></CardHeader>
      <CardContent>
        <p className="text-zinc-400">Premium users get coach assignment, exercise tasks, and diet assignments. Your current access is free.</p>
        {latestStatus ? <p className="mt-3 text-sm text-lime-200">Latest request: {latestStatus}</p> : null}
        <Link href="/payment"><Button className="mt-4">Subscribe now</Button></Link>
      </CardContent>
    </Card>
  );
}
