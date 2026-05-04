"use client";

import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function AdminSubscriptionsPage() {
  const data = useQuery({ queryKey: ["admin-users-plans"], queryFn: () => api<any>("/api/admin/users?pageSize=5") });
  return (
    <AppShell>
      <Badge>Payment oversight</Badge>
      <h1 className="mt-3 text-4xl font-black">Subscriptions</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle>Subscription plans</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table><THead><TR><TH>Plan</TH><TH>Key</TH><TH>Price</TH><TH>Roles</TH></TR></THead><TBody>{(data.data?.plans ?? []).map((plan: any) => <TR key={plan.planId}><TD>{plan.name}</TD><TD>{plan.planKey}</TD><TD>${(plan.monthlyPriceCents / 100).toFixed(0)}/mo</TD><TD>{plan.allowedRoleNames?.join(", ")}</TD></TR>)}</TBody></Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
