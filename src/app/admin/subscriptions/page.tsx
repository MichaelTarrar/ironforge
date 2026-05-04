"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

type Plan = {
  planId: number;
  planKey: string;
  name: string;
  monthlyPriceCents: number;
  allowedRoleNames?: string[];
  features?: string[];
};

export default function AdminSubscriptionsPage() {
  const data = useQuery({ queryKey: ["admin-users-plans"], queryFn: () => api<{ plans: Plan[] }>("/api/admin/users?pageSize=5") });
  const overview = useQuery({ queryKey: ["admin-overview"], queryFn: () => api<any>("/api/admin/overview") });

  return (
    <AppShell>
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      <Badge className="mt-5">Subscription management</Badge>
      <h1 className="mt-3 text-4xl font-black">Subscriptions</h1>
      <p className="mt-2 text-sm text-zinc-400">Review available plans and active subscription records. Plan access is assigned through admin user management.</p>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card><CardContent className="pt-5"><p className="text-sm text-zinc-400">Active subscriptions</p><p className="mt-2 text-3xl font-black">{overview.data?.counts.activeSubscriptions ?? 0}</p></CardContent></Card>
        <Card><CardContent className="pt-5"><p className="text-sm text-zinc-400">Premium users</p><p className="mt-2 text-3xl font-black">{overview.data?.counts.premiumUsers ?? 0}</p></CardContent></Card>
        <Card><CardContent className="pt-5"><p className="text-sm text-zinc-400">Internal roles</p><p className="mt-2 text-3xl font-black">{(overview.data?.counts.coaches ?? 0) + (overview.data?.counts.admins ?? 0)}</p></CardContent></Card>
      </div>

      <Card className="mt-4">
        <CardHeader><CardTitle>Subscription plans</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Plan</TH><TH>Key</TH><TH>Price</TH><TH>Roles</TH><TH>Features</TH></TR></THead>
            <TBody>
              {(data.data?.plans ?? []).map((plan) => (
                <TR key={plan.planId}>
                  <TD>{plan.name}</TD>
                  <TD>{plan.planKey}</TD>
                  <TD>${(plan.monthlyPriceCents / 100).toFixed(0)}/mo</TD>
                  <TD>{plan.allowedRoleNames?.join(", ")}</TD>
                  <TD>{plan.features?.slice(0, 3).join(", ")}</TD>
                </TR>
              ))}
              {data.isLoading ? <TR><TD colSpan={5}>Loading plans...</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
