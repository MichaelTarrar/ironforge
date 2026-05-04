"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ClipboardCheck, Play } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function AssignedTrainingPage() {
  const plans = useQuery({ queryKey: ["assigned-training"], queryFn: () => api<any>("/api/training/assigned") });
  return (
    <AppShell>
      <Link href="/training" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Training</Link>
      <Badge className="mt-5">Coach-assigned training</Badge>
      <h1 className="mt-3 text-4xl font-black">Assigned Training</h1>
      <p className="mt-2 text-sm text-zinc-400">Track exact workout prescriptions from your coach and submit logged workout data for automatic validation.</p>
      <Card className="mt-6">
        <CardHeader><CardTitle>Workout assignments</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Plan</TH><TH>Coach</TH><TH>Type</TH><TH>Due</TH><TH>Status</TH><TH>Rule</TH><TH>Actions</TH></TR></THead>
            <TBody>
              {(plans.data?.plans ?? []).map((plan: any) => (
                <TR key={plan.planId}>
                  <TD><ClipboardCheck className="mr-2 inline h-4 w-4 text-lime-200" />{plan.title}<span className="block text-xs text-zinc-500">{plan.description ?? "No description"}</span></TD>
                  <TD>{plan.coach?.displayName ?? "Coach"}</TD>
                  <TD>{plan.workoutType}</TD>
                  <TD>{plan.dueDate ? new Date(plan.dueDate).toLocaleDateString() : "open"}</TD>
                  <TD><Badge>{plan.status}</Badge></TD>
                  <TD>{plan.completionRule}</TD>
                  <TD><div className="flex flex-wrap gap-2"><Link href={`/training/assigned/${plan.planId}`}><Button size="sm" variant="secondary">View</Button></Link><Link href={`/training/assigned/${plan.planId}/start`}><Button size="sm"><Play className="h-4 w-4" /> Start</Button></Link></div></TD>
                </TR>
              ))}
              {plans.isLoading ? <TR><TD colSpan={7}>Loading assigned workouts...</TD></TR> : null}
              {!plans.isLoading && !(plans.data?.plans ?? []).length ? <TR><TD colSpan={7}>No assigned workouts yet.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
