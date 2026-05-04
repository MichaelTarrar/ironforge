"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock, CreditCard, X } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

type Plan = {
  planId: number;
  planKey: string;
  name: string;
  monthlyPriceCents: number;
  allowedRoleNames?: string[];
};
type Approval = {
  requestId: string;
  planKey: string;
  status: string;
  cardBrand?: string | null;
  cardLast4: string;
  cardName: string;
  billingEmail?: string | null;
  amountCents: number;
  requestedAt: string;
  user: {
    displayName: string;
    username: string;
    email: string;
    subscriptionStatus: string;
    isActive: boolean;
  };
};
type ApprovalsResponse = { requests: Approval[]; stats: { pending: number; approved: number; denied: number } };

function describePayment(requestRecord: Approval) {
  if (requestRecord.cardLast4 === "manual") return `${requestRecord.cardBrand ?? "Manual"} authorization`;
  return `${requestRecord.cardBrand ?? "Card"} ending ${requestRecord.cardLast4}`;
}

function statusClass(status: string) {
  if (status === "approved") return "border-lime-300/30 bg-lime-300/10 text-lime-200";
  if (status === "denied") return "border-red-300/30 bg-red-500/10 text-red-200";
  return "border-amber-300/30 bg-amber-300/10 text-amber-100";
}

export default function AdminSubscriptionsPage() {
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: ["admin-users-plans"], queryFn: () => api<{ plans: Plan[] }>("/api/admin/users?pageSize=5") });
  const approvals = useQuery({ queryKey: ["admin-approvals"], queryFn: () => api<ApprovalsResponse>("/api/admin/approvals") });
  const decideApproval = useMutation({
    mutationFn: (payload: { requestId: string; status: "approved" | "denied" }) => api("/api/admin/approvals", { method: "PATCH", body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-approvals"] });
      queryClient.invalidateQueries({ queryKey: ["admin-users-plans"] });
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  return (
    <AppShell>
      <Badge>Payment oversight</Badge>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black">Subscriptions</h1>
          <p className="mt-2 text-sm text-zinc-400">Review payment requests and manage plan access.</p>
        </div>
        <Badge className="border-amber-300/30 bg-amber-300/10 text-amber-100">
          <Clock className="mr-1 h-3.5 w-3.5" /> {approvals.data?.stats.pending ?? 0} pending
        </Badge>
      </div>

      {decideApproval.error ? <p className="mt-4 rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{(decideApproval.error as Error).message}</p> : null}

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-sm text-zinc-400">Pending</p>
            <p className="mt-2 text-3xl font-black text-white">{approvals.data?.stats.pending ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-sm text-zinc-400">Approved</p>
            <p className="mt-2 text-3xl font-black text-white">{approvals.data?.stats.approved ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-sm text-zinc-400">Denied</p>
            <p className="mt-2 text-3xl font-black text-white">{approvals.data?.stats.denied ?? 0}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Pending approval queue</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead>
              <TR><TH>User</TH><TH>Plan</TH><TH>Payment</TH><TH>Requested</TH><TH>Status</TH><TH>Options</TH></TR>
            </THead>
            <TBody>
              {approvals.isLoading ? (
                <TR><TD colSpan={6}>Loading approvals...</TD></TR>
              ) : (approvals.data?.requests ?? []).length ? (
                (approvals.data?.requests ?? []).map((requestRecord) => (
                  <TR key={requestRecord.requestId}>
                    <TD>
                      {requestRecord.user.displayName}
                      <span className="block text-xs text-zinc-500">{requestRecord.user.email}</span>
                    </TD>
                    <TD>{requestRecord.planKey}</TD>
                    <TD>
                      <span className="flex items-center gap-2"><CreditCard className="h-4 w-4 text-lime-200" /> {describePayment(requestRecord)}</span>
                      <span className="block text-xs text-zinc-500">${(requestRecord.amountCents / 100).toFixed(0)}/mo, {requestRecord.billingEmail ?? requestRecord.user.email}</span>
                    </TD>
                    <TD>{new Date(requestRecord.requestedAt).toLocaleDateString()}</TD>
                    <TD><Badge className={statusClass(requestRecord.status)}>{requestRecord.status}</Badge></TD>
                    <TD className="space-x-2">
                      <Button size="sm" disabled={requestRecord.status !== "pending" || decideApproval.isPending} onClick={() => decideApproval.mutate({ requestId: requestRecord.requestId, status: "approved" })}>
                        <Check className="h-4 w-4" /> Approve
                      </Button>
                      <Button size="sm" variant="danger" disabled={requestRecord.status !== "pending" || decideApproval.isPending} onClick={() => decideApproval.mutate({ requestId: requestRecord.requestId, status: "denied" })}>
                        <X className="h-4 w-4" /> Deny
                      </Button>
                    </TD>
                  </TR>
                ))
              ) : (
                <TR><TD colSpan={6}>No payment requests yet.</TD></TR>
              )}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Subscription plans</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Plan</TH><TH>Key</TH><TH>Price</TH><TH>Roles</TH></TR></THead>
            <TBody>
              {(data.data?.plans ?? []).map((plan) => (
                <TR key={plan.planId}>
                  <TD>{plan.name}</TD>
                  <TD>{plan.planKey}</TD>
                  <TD>${(plan.monthlyPriceCents / 100).toFixed(0)}/mo</TD>
                  <TD>{plan.allowedRoleNames?.join(", ")}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
