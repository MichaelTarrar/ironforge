"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Send } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function ProfileSubscriptionPage() {
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: ["subscription-me"], queryFn: () => api<any>("/api/subscription/me") });
  const [form, setForm] = React.useState({ requestedPlan: "premium", billingDuration: "monthly", userMessage: "" });
  const requestPlan = useMutation({
    mutationFn: () => api("/api/subscription/request", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["subscription-me"] }),
  });
  const current = data.data?.subscription;
  const pending = data.data?.latestRequest?.status === "pending";
  return (
    <AppShell>
      <Link href="/profile" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Profile</Link>
      <Badge className="mt-5">Subscription request</Badge>
      <h1 className="mt-3 text-4xl font-black">Subscription</h1>
      <p className="mt-2 text-sm text-zinc-400">Authenticated users can request plan changes here. Public pages still do not accept anonymous payment requests.</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader><CardTitle>Current plan</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm text-zinc-300">
            <ReadOnly label="Plan" value={current?.plan?.name ?? data.data?.user?.subscriptionStatus ?? "free"} />
            <ReadOnly label="Status" value={current?.status ?? data.data?.user?.subscriptionStatus ?? "free"} />
            <ReadOnly label="Started" value={current?.startedAt ? new Date(current.startedAt).toLocaleDateString() : "Not available"} />
            <ReadOnly label="Expires" value={current?.currentPeriodEnd ? new Date(current.currentPeriodEnd).toLocaleDateString() : "No expiry"} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Request plan access</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {pending ? <p className="rounded-md border border-amber-300/30 bg-amber-300/10 p-3 text-sm text-amber-100">You have a pending request. An admin can approve or reject it from subscription management.</p> : null}
            <Field label="Selected plan" required><Select value={form.requestedPlan} options={["free", "premium", "coach_pro"]} labels={["Free", "Premium", "Coach Plan"]} onChange={(value) => setForm({ ...form, requestedPlan: value })} /></Field>
            <Field label="Billing duration" required><Select value={form.billingDuration} options={["monthly", "3_months", "6_months", "yearly"]} labels={["Monthly", "3 months", "6 months", "Yearly"]} onChange={(value) => setForm({ ...form, billingDuration: value })} /></Field>
            <Field label="Message" helper="Optional"><Input value={form.userMessage} onChange={(event) => setForm({ ...form, userMessage: event.target.value })} placeholder="Anything the admin should know" /></Field>
            {requestPlan.error ? <p className="text-sm text-red-200">{(requestPlan.error as Error).message}</p> : null}
            {requestPlan.isSuccess ? <p className="text-sm text-lime-200">Request submitted.</p> : null}
            <Button disabled={pending || requestPlan.isPending} onClick={() => requestPlan.mutate()}><Send className="h-4 w-4" /> Submit request</Button>
          </CardContent>
        </Card>
      </div>
      <Card className="mt-4">
        <CardHeader><CardTitle>Request history</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Plan</TH><TH>Duration</TH><TH>Status</TH><TH>Requested</TH><TH>Admin note</TH></TR></THead>
            <TBody>{(data.data?.requests ?? []).map((request: any) => <TR key={request.requestId}><TD>{request.requestedPlan}</TD><TD>{request.billingDuration}</TD><TD><Badge>{request.status}</Badge></TD><TD>{new Date(request.createdAt).toLocaleString()}</TD><TD>{request.adminMessage ?? ""}</TD></TR>)}</TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs uppercase text-zinc-500">{label}</p><p className="mt-1 font-semibold text-white">{value || "Not set"}</p></div>;
}

function Field({ label, helper, required, children }: { label: string; helper?: string; required?: boolean; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-zinc-200">{label} <span className={required ? "text-xs text-lime-200" : "text-xs text-zinc-500"}>{required ? "Required" : helper ?? "Optional"}</span><span className="mt-2 block">{children}</span></label>;
}

function Select({ value, options, labels, onChange }: { value: string; options: string[]; labels: string[]; onChange: (value: string) => void }) {
  return <select className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white" value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option, index) => <option key={option} value={option}>{labels[index]}</option>)}</select>;
}
