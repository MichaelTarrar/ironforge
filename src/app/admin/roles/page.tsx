"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function AdminRolesPage() {
  const data = useQuery({ queryKey: ["admin-users-roles"], queryFn: () => api<any>("/api/admin/users?pageSize=5") });
  return (
    <AppShell>
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      <Badge>Admin Only</Badge>
      <h1 className="mt-3 text-4xl font-black">Roles</h1>
      <p className="mt-2 text-sm text-zinc-400">Review platform roles used by strict account separation.</p>
      <Card className="mt-6">
        <CardHeader><CardTitle>Role management overview</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table><THead><TR><TH>Role</TH><TH>Description</TH><TH>System</TH></TR></THead><TBody>{(data.data?.roles ?? []).map((role: any) => <TR key={role.roleId}><TD>{role.roleName}</TD><TD>{role.description}</TD><TD>{role.isSystemRole ? "yes" : "no"}</TD></TR>)}</TBody></Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
