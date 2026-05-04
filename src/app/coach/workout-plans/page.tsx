"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function CoachWorkoutPlansPage() {
  const clients = useQuery({ queryKey: ["coach-clients"], queryFn: () => api<any>("/api/coach/clients") });
  return (
    <AppShell>
      <Link href="/coach" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Coach Dashboard</Link>
      <Badge className="mt-5">Workout plans</Badge>
      <h1 className="mt-3 text-4xl font-black">Workout Plans</h1>
      <p className="mt-2 text-sm text-zinc-400">Review assigned workout tasks and client adherence.</p>
      <Card className="mt-6">
        <CardHeader><CardTitle>Assigned workout work</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Client</TH><TH>Latest tasks</TH><TH>Workout adherence</TH><TH>Access</TH></TR></THead>
            <TBody>
              {(clients.data?.clients ?? []).map((relationship: any) => (
                <TR key={relationship.relationshipId}>
                  <TD>{relationship.client.displayName}</TD>
                  <TD>{relationship.client.assignedTasks?.filter((task: any) => task.taskType === "exercise").slice(0, 3).map((task: any) => `${task.title} (${task.status})`).join(", ") || "No workout tasks"}</TD>
                  <TD>{relationship.accessWorkouts ? `${relationship.workoutAdherencePct ?? 0}%` : "blocked"}</TD>
                  <TD>{relationship.clientConsent ? "consented" : "pending consent"}</TD>
                </TR>
              ))}
              {clients.isLoading ? <TR><TD colSpan={4}>Loading workout plans...</TD></TR> : null}
              {!clients.isLoading && !(clients.data?.clients ?? []).length ? <TR><TD colSpan={4}>No active clients yet.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
