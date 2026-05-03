"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Dumbbell } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

type Task = { taskId: string; title: string; description?: string | null; status: string; dueAt?: string | null; assignedBy?: { displayName: string } };

export default function AssignedExercisesPage() {
  const queryClient = useQueryClient();
  const tasks = useQuery({ queryKey: ["assigned-tasks", "exercise"], queryFn: () => api<any>("/api/assigned-tasks?type=exercise") });
  const complete = useMutation({
    mutationFn: (taskId: string) => api("/api/assigned-tasks", { method: "PATCH", body: JSON.stringify({ taskId, status: "completed" }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["assigned-tasks"] }),
  });

  return (
    <AppShell>
      <Badge>Coach-assigned work</Badge>
      <h1 className="mt-3 text-4xl font-black">Assigned Exercises</h1>
      {tasks.data?.premium === false ? (
        <PremiumGate latestStatus={tasks.data.latestRequest?.status} />
      ) : (
        <Card className="mt-6">
          <CardHeader><CardTitle>Exercise assignments</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <THead><TR><TH>Task</TH><TH>Coach</TH><TH>Due</TH><TH>Status</TH><TH>Options</TH></TR></THead>
              <TBody>
                {(tasks.data?.tasks ?? []).map((task: Task) => (
                  <TR key={task.taskId}>
                    <TD><Dumbbell className="mr-2 inline h-4 w-4 text-lime-200" />{task.title}<span className="block text-xs text-zinc-500">{task.description || "No notes"}</span></TD>
                    <TD>{task.assignedBy?.displayName ?? "Coach"}</TD>
                    <TD>{task.dueAt ? new Date(task.dueAt).toLocaleDateString() : "open"}</TD>
                    <TD><Badge>{task.status}</Badge></TD>
                    <TD><Button size="sm" disabled={task.status === "completed" || complete.isPending} onClick={() => complete.mutate(task.taskId)}><CheckCircle2 className="h-4 w-4" /> Done</Button></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </AppShell>
  );
}

function PremiumGate({ latestStatus }: { latestStatus?: string }) {
  return (
    <Card className="mt-6">
      <CardHeader><CardTitle>Premium exercise coaching</CardTitle></CardHeader>
      <CardContent>
        <p className="text-zinc-400">Assigned exercises are available to paid users after an admin approves the subscription and assigns a coach.</p>
        {latestStatus ? <p className="mt-3 text-sm text-lime-200">Latest request: {latestStatus}</p> : null}
        <Link href="/payment"><Button className="mt-4">Subscribe now</Button></Link>
      </CardContent>
    </Card>
  );
}
