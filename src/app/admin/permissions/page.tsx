"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function AdminPermissionsPage() {
  const data = useQuery({ queryKey: ["admin-schema-summary"], queryFn: () => api<any>("/api/admin/schema-summary") });
  return (
    <AppShell>
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      <h1 className="text-4xl tracking-wide sm:text-5xl">Permissions</h1>
      <p className="mt-2 text-sm text-soft">Inspect permission notes and access-control rules.</p>
      <Card className="mt-6">
        <CardHeader><CardTitle>Permission overview</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table><THead><TR><TH>Area</TH><TH>Notes</TH></TR></THead><TBody>{(data.data?.notes ?? []).map((note: string) => <TR key={note}><TD>Platform rule</TD><TD>{note}</TD></TR>)}</TBody></Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
