"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function CoachClientsPage() {
  const clients = useQuery({ queryKey: ["coach-clients"], queryFn: () => api<any>("/api/coach/clients") });
  return (
    <AppShell>
      <Link href="/coach" className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Back to Coach Dashboard</Link>
      <Badge className="mt-5">Client management</Badge>
      <h1 className="text-4xl tracking-wide sm:text-5xl">Clients</h1>
      <p className="mt-2 text-sm text-soft">Active and pending clients are loaded only from coach-client relationships.</p>
      <Card className="mt-6">
        <CardHeader><CardTitle>Active clients</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Client</TH><TH>Goal</TH><TH>Plan</TH><TH>Nutrition</TH><TH>Workouts</TH><TH>Consent</TH><TH></TH></TR></THead>
            <TBody>
              {(clients.data?.clients ?? []).map((relationship: any) => (
                <TR key={relationship.relationshipId}>
                  <TD>{relationship.client.displayName}<span className="block text-xs text-soft">{relationship.client.email}</span></TD>
                  <TD>{relationship.client.athleteProfile?.primaryGoal ?? "No goal"}</TD>
                  <TD>{relationship.client.coachDietPlansReceived?.[0]?.title ?? "No active plan"}</TD>
                  <TD>{relationship.accessNutrition ? `${relationship.nutritionCompliancePct ?? 0}%` : "blocked"}</TD>
                  <TD>{relationship.accessWorkouts ? `${relationship.workoutAdherencePct ?? 0}%` : "blocked"}</TD>
                  <TD>{relationship.clientConsent ? "consented" : "pending"}</TD>
                  <TD><Link href={`/coach/clients/${relationship.client.userId}`}><Button size="sm" variant="secondary">View Client</Button></Link></TD>
                </TR>
              ))}
              {clients.isLoading ? <TR><TD colSpan={7}>Loading clients...</TD></TR> : null}
              {!clients.isLoading && !(clients.data?.clients ?? []).length ? <TR><TD colSpan={7}>No active clients yet.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
