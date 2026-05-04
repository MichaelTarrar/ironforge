"use client";

import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function AdminPermissionsPage() {
  const data = useQuery({ queryKey: ["admin-schema-summary"], queryFn: () => api<any>("/api/admin/schema-summary") });
  return (
    <AppShell>
      <Badge>Admin Only</Badge>
      <h1 className="mt-3 text-4xl font-black">Permissions</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle>Permission overview</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table><THead><TR><TH>Area</TH><TH>Notes</TH></TR></THead><TBody>{(data.data?.notes ?? []).map((note: string) => <TR key={note}><TD>Platform rule</TD><TD>{note}</TD></TR>)}</TBody></Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
