"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Eye, XCircle } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

type Plan = { planId: number; planKey: string; name: string; monthlyPriceCents: number; allowedRoleNames?: string[]; features?: string[] };

export default function AdminSubscriptionsPage() {
  const queryClient = useQueryClient();
  const [review, setReview] = React.useState<any>(null);
  const [adminMessage, setAdminMessage] = React.useState("");
  const data = useQuery({ queryKey: ["admin-users-plans"], queryFn: () => api<{ plans: Plan[] }>("/api/admin/users?pageSize=5") });
  const requests = useQuery({ queryKey: ["admin-subscription-requests"], queryFn: () => api<any>("/api/admin/subscription-requests") });
  const overview = useQuery({ queryKey: ["admin-overview"], queryFn: () => api<any>("/api/admin/overview") });
  const decide = useMutation({
    mutationFn: ({ requestId, status }: { requestId: string; status: string }) => api(`/api/admin/subscription-requests/${requestId}`, { method: "PATCH", body: JSON.stringify({ status, adminMessage }) }),
    onSuccess: () => {
      setReview(null);
      setAdminMessage("");
      queryClient.invalidateQueries({ queryKey: ["admin-subscription-requests"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  return (
    <AppShell>
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      <Badge className="mt-5">Subscription management</Badge>
      <h1 className="mt-3 text-4xl font-black">Subscriptions</h1>
      <p className="mt-2 text-sm text-zinc-400">Review plans, active subscriptions, and authenticated user upgrade requests.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-4">
        <Stat label="Active subscriptions" value={overview.data?.counts.activeSubscriptions ?? 0} />
        <Stat label="Premium users" value={overview.data?.counts.premiumUsers ?? 0} />
        <Stat label="Pending requests" value={requests.data?.stats?.pending ?? 0} />
        <Stat label="Approved requests" value={requests.data?.stats?.approved ?? 0} />
      </div>
      <Card className="mt-4">
        <CardHeader><CardTitle>Subscription requests</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>User</TH><TH>Current plan</TH><TH>Requested</TH><TH>Duration</TH><TH>Status</TH><TH>Message</TH><TH>Actions</TH></TR></THead>
            <TBody>
              {(requests.data?.requests ?? []).map((request: any) => (
                <TR key={request.requestId}>
                  <TD>{request.user.displayName}<span className="block text-xs text-zinc-500">{request.user.email}</span></TD>
                  <TD>{request.user.subscriptions?.[0]?.plan?.name ?? request.user.subscriptionStatus}</TD>
                  <TD>{request.requestedPlan}</TD>
                  <TD>{request.billingDuration}</TD>
                  <TD><Badge>{request.status}</Badge></TD>
                  <TD>{request.userMessage ?? ""}</TD>
                  <TD><div className="flex flex-wrap gap-2"><Button size="sm" variant="secondary" onClick={() => { setReview(request); setAdminMessage(request.adminMessage ?? ""); }}><Eye className="h-4 w-4" /> View</Button>{request.status === "pending" ? <><Button size="sm" onClick={() => decide.mutate({ requestId: request.requestId, status: "approved" })}><CheckCircle2 className="h-4 w-4" /> Approve</Button><Button size="sm" variant="danger" onClick={() => decide.mutate({ requestId: request.requestId, status: "rejected" })}><XCircle className="h-4 w-4" /> Reject</Button></> : null}</div></TD>
                </TR>
              ))}
              {requests.isLoading ? <TR><TD colSpan={7}>Loading subscription requests...</TD></TR> : null}
              {!requests.isLoading && !(requests.data?.requests ?? []).length ? <TR><TD colSpan={7}>No subscription requests yet.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
      <Card className="mt-4">
        <CardHeader><CardTitle>Subscription plans</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Plan</TH><TH>Key</TH><TH>Price</TH><TH>Roles</TH><TH>Features</TH></TR></THead>
            <TBody>{(data.data?.plans ?? []).map((plan) => <TR key={plan.planId}><TD>{plan.name}</TD><TD>{plan.planKey}</TD><TD>${(plan.monthlyPriceCents / 100).toFixed(0)}/mo</TD><TD>{plan.allowedRoleNames?.join(", ")}</TD><TD>{plan.features?.slice(0, 3).join(", ")}</TD></TR>)}</TBody>
          </Table>
        </CardContent>
      </Card>
      <Dialog open={Boolean(review)} onOpenChange={(open) => !open && setReview(null)} title="Subscription request">
        <div className="space-y-4">
          <p className="text-sm text-zinc-300">{review?.user?.displayName} requested <b>{review?.requestedPlan}</b> for <b>{review?.billingDuration}</b>.</p>
          <p className="text-sm text-zinc-400">{review?.userMessage || "No user note."}</p>
          <Input value={adminMessage} onChange={(event) => setAdminMessage(event.target.value)} placeholder="Admin note" />
          {decide.error ? <p className="text-sm text-red-200">{(decide.error as Error).message}</p> : null}
          {review?.status === "pending" ? <div className="flex gap-2"><Button onClick={() => decide.mutate({ requestId: review.requestId, status: "approved" })}>Approve</Button><Button variant="danger" onClick={() => decide.mutate({ requestId: review.requestId, status: "rejected" })}>Reject</Button></div> : null}
        </div>
      </Dialog>
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return <Card className="p-4"><p className="text-sm text-zinc-400">{label}</p><p className="mt-2 text-3xl font-black">{value}</p></Card>;
}
