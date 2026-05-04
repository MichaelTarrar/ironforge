"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { formatNumber } from "@/lib/utils";

export default function CoachDietPlansPage() {
  const clients = useQuery({ queryKey: ["coach-clients"], queryFn: () => api<any>("/api/coach/clients") });
  return (
    <AppShell>
      <Link href="/coach" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Coach Dashboard</Link>
      <Badge className="mt-5">Diet plans</Badge>
      <h1 className="mt-3 text-4xl font-black">Diet Plans</h1>
      <p className="mt-2 text-sm text-zinc-400">Review active client nutrition assignments and adherence.</p>
      <Card className="mt-6">
        <CardHeader><CardTitle>Assigned plans</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Client</TH><TH>Plan</TH><TH>Targets</TH><TH>Duration</TH><TH>Compliance</TH></TR></THead>
            <TBody>
              {(clients.data?.clients ?? []).map((relationship: any) => {
                const plan = relationship.client.coachDietPlansReceived?.[0];
                return (
                  <TR key={relationship.relationshipId}>
                    <TD>{relationship.client.displayName}</TD>
                    <TD>{plan?.title ?? "No active plan"}</TD>
                    <TD>{plan ? `${formatNumber(plan.caloriesTarget)} kcal / ${formatNumber(plan.proteinGTarget)}g protein` : "Not set"}</TD>
                    <TD>{relationship.planDurationLabel ?? "Duration not set"}</TD>
                    <TD>{relationship.accessNutrition ? `${relationship.nutritionCompliancePct ?? 0}%` : "blocked"}</TD>
                  </TR>
                );
              })}
              {clients.isLoading ? <TR><TD colSpan={5}>Loading diet plans...</TD></TR> : null}
              {!clients.isLoading && !(clients.data?.clients ?? []).length ? <TR><TD colSpan={5}>No active clients yet.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
