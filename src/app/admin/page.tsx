"use client";

import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function AdminPage() {
  const admin = useQuery({ queryKey: ["admin-users"], queryFn: () => api<any>("/api/admin/users") });
  return (
    <AppShell>
      <Badge>RBAC administration</Badge>
      <h1 className="mt-3 text-4xl font-black">Admin</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle>Users and roles</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          {admin.error ? <p className="text-sm text-red-200">{(admin.error as Error).message}</p> : null}
          <Table>
            <THead><TR><TH>User</TH><TH>Email</TH><TH>Subscription</TH><TH>Roles</TH><TH>Onboarded</TH></TR></THead>
            <TBody>
              {(admin.data?.users ?? []).map((user: any) => (
                <TR key={user.userId}>
                  <TD>{user.displayName}</TD><TD>{user.email}</TD><TD>{user.subscriptionStatus}</TD>
                  <TD>{user.userRoles.map((role: any) => role.role.roleName).join(", ")}</TD>
                  <TD>{user.onboardingCompleted ? "yes" : "no"}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
