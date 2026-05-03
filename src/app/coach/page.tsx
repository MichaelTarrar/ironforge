"use client";

import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function CoachPage() {
  const clients = useQuery({ queryKey: ["coach-clients"], queryFn: () => api<any>("/api/coach/clients") });
  return (
    <AppShell>
      <Badge>Consent-aware coaching</Badge>
      <h1 className="mt-3 text-4xl font-black">Coach</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle>Clients</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          {clients.error ? <p className="text-sm text-red-200">{(clients.error as Error).message}</p> : null}
          <Table>
            <THead><TR><TH>Client</TH><TH>Status</TH><TH>Nutrition</TH><TH>Workouts</TH><TH>Metrics</TH></TR></THead>
            <TBody>
              {(clients.data?.clients ?? []).map((relationship: any) => (
                <TR key={relationship.relationshipId}>
                  <TD>{relationship.client.displayName}</TD><TD>{relationship.status}</TD>
                  <TD>{relationship.accessNutrition ? "consented" : "blocked"}</TD>
                  <TD>{relationship.accessWorkouts ? "consented" : "blocked"}</TD>
                  <TD>{relationship.accessMetrics ? "consented" : "blocked"}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
