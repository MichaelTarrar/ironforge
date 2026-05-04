"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { Users, Utensils, Dumbbell, AlertTriangle } from "lucide-react";

export default function CoachReportsPage() {
  const clients = useQuery({ queryKey: ["coach-clients"], queryFn: () => api<any>("/api/coach/clients") });
  const stats = clients.data?.stats ?? {};
  return (
    <AppShell>
      <Link href="/coach" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Coach Dashboard</Link>
      <Badge className="mt-5">Client reports</Badge>
      <h1 className="mt-3 text-4xl font-black">Reports</h1>
      <p className="mt-2 text-sm text-zinc-400">Relationship-backed adherence, alerts, and recent client activity.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active clients" value={String(stats.clients ?? 0)} detail="Relationship-backed" icon={Users} />
        <StatCard label="Diet plans" value={String(stats.assignedDietPlans ?? 0)} detail="Active nutrition assignments" icon={Utensils} />
        <StatCard label="Workout tasks" value={String(stats.assignedWorkoutPlans ?? 0)} detail="Assigned work" icon={Dumbbell} />
        <StatCard label="Nutrition alerts" value={String(stats.belowNutritionThreshold ?? 0)} detail="Below threshold" icon={AlertTriangle} />
      </div>
      <Card className="mt-6">
        <CardHeader><CardTitle>Recent client activity</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Client</TH><TH>Nutrition</TH><TH>Workouts</TH><TH>Last log</TH></TR></THead>
            <TBody>
              {(clients.data?.clients ?? []).map((relationship: any) => (
                <TR key={relationship.relationshipId}>
                  <TD>{relationship.client.displayName}</TD>
                  <TD>{relationship.accessNutrition ? `${relationship.nutritionCompliancePct ?? 0}%` : "blocked"}</TD>
                  <TD>{relationship.accessWorkouts ? `${relationship.workoutAdherencePct ?? 0}%` : "blocked"}</TD>
                  <TD>{relationship.lastClientLogAt ? new Date(relationship.lastClientLogAt).toLocaleString() : "No recent log"}</TD>
                </TR>
              ))}
              {clients.isLoading ? <TR><TD colSpan={4}>Loading reports...</TD></TR> : null}
              {!clients.isLoading && !(clients.data?.clients ?? []).length ? <TR><TD colSpan={4}>No active clients yet.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
