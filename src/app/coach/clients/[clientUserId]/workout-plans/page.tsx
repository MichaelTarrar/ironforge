"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Eye, Pencil } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function ClientWorkoutPlansPage() {
  const params = useParams<{ clientUserId: string }>();
  const plans = useQuery({ queryKey: ["coach-client-workout-plans", params.clientUserId], queryFn: () => api<any>(`/api/coach/clients/${params.clientUserId}/workout-plans`) });
  const client = plans.data?.plans?.[0]?.client;
  return (
    <AppShell>
      <Link href={`/coach/clients/${params.clientUserId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Back to Client</Link>
      <Badge className="mt-5">Client workout plans</Badge>
      <h1 className="text-4xl tracking-wide sm:text-5xl">{client?.displayName ?? "Client"} Workout Plans</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle>Assigned plans</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Title</TH><TH>Type</TH><TH>Due</TH><TH>Status</TH><TH>Completion</TH><TH>Actions</TH></TR></THead>
            <TBody>
              {(plans.data?.plans ?? []).map((plan: any) => (
                <TR key={plan.planId}>
                  <TD>{plan.title}</TD><TD>{plan.workoutType}</TD><TD>{plan.dueDate ? new Date(plan.dueDate).toLocaleDateString() : "open"}</TD><TD><Badge>{plan.status}</Badge></TD><TD>{plan.completions?.[0]?.completionScore ?? 0}%</TD>
                  <TD><div className="flex gap-2"><Link href={`/coach/workout-plans/${plan.planId}`}><Button size="sm" variant="secondary"><Eye className="h-4 w-4" /> View</Button></Link><Link href={`/coach/workout-plans/${plan.planId}/edit`}><Button size="sm" variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link></div></TD>
                </TR>
              ))}
              {plans.isLoading ? <TR><TD colSpan={6}>Loading workout plans...</TD></TR> : null}
              {!plans.isLoading && !(plans.data?.plans ?? []).length ? <TR><TD colSpan={6}>No workout plans assigned.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
