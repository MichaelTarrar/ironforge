"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Eye, Pencil } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { formatNumber } from "@/lib/utils";

export default function CoachDietPlansPage() {
  const plans = useQuery({ queryKey: ["coach-diet-plans"], queryFn: () => api<any>("/api/coach/diet-plans") });
  return (
    <AppShell>
      <Link href="/coach" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Coach Dashboard</Link>
      <Badge className="mt-5">Diet plans</Badge>
      <h1 className="mt-3 text-4xl font-black">Diet Plans</h1>
      <p className="mt-2 text-sm text-zinc-400">Review active client nutrition assignments, daily completion, and logged foods.</p>
      <Card className="mt-6">
        <CardHeader><CardTitle>Assigned plans</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Client</TH><TH>Plan</TH><TH>Targets</TH><TH>Date range</TH><TH>Status</TH><TH>Completions</TH><TH>Actions</TH></TR></THead>
            <TBody>
              {(plans.data?.plans ?? []).map((plan: any) => (
                <TR key={plan.planId}>
                  <TD>{plan.client?.displayName}</TD>
                  <TD>{plan.title}</TD>
                  <TD>{formatNumber(plan.caloriesTarget)} kcal / {formatNumber(plan.proteinGTarget)}g protein</TD>
                  <TD>{new Date(plan.startDate).toLocaleDateString()} to {new Date(plan.endDate).toLocaleDateString()}</TD>
                  <TD><Badge>{plan.status}</Badge></TD>
                  <TD>{plan.completions?.filter((item: any) => item.markedComplete).length ?? 0}</TD>
                  <TD><div className="flex flex-wrap gap-2"><Link href={`/coach/diet-plans/${plan.planId}`}><Button size="sm" variant="secondary"><Eye className="h-4 w-4" /> View</Button></Link><Link href={`/coach/diet-plans/${plan.planId}/edit`}><Button size="sm" variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link></div></TD>
                </TR>
              ))}
              {plans.isLoading ? <TR><TD colSpan={7}>Loading diet plans...</TD></TR> : null}
              {!plans.isLoading && !(plans.data?.plans ?? []).length ? <TR><TD colSpan={7}>No diet plans assigned yet.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
