"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Save } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/client-api";

export default function CoachReportEditPage() {
  const params = useParams<{ reportId: string }>();
  const router = useRouter();
  const detail = useQuery({ queryKey: ["coach-report", params.reportId], queryFn: () => api<any>(`/api/coach/reports/${params.reportId}`) });
  const [form, setForm] = React.useState<any>(null);
  React.useEffect(() => {
    const report = detail.data?.report;
    if (report && !form) setForm({ title: report.title, reportType: report.reportType, summary: report.summary, startDate: report.startDate.slice(0, 10), endDate: report.endDate.slice(0, 10) });
  }, [detail.data?.report, form]);
  const save = useMutation({
    mutationFn: () => api(`/api/coach/reports/${params.reportId}`, { method: "PATCH", body: JSON.stringify(form) }),
    onSuccess: () => router.push(`/coach/reports/${params.reportId}`),
  });
  if (!form) return <AppShell><p className="text-soft">Loading report...</p></AppShell>;
  return (
    <AppShell>
      <Link href={`/coach/reports/${params.reportId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Back to Report</Link>
      <Badge className="mt-5">Edit report</Badge>
      <h1 className="text-4xl tracking-wide sm:text-5xl">Edit Report</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle>Report fields</CardTitle></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="Title" required><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
          <Field label="Report type" required><Input value={form.reportType} onChange={(event) => setForm({ ...form, reportType: event.target.value })} /></Field>
          <Field label="Start date" required><Input type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} /></Field>
          <Field label="End date" required><Input type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} /></Field>
          <label className="block text-sm font-medium text-foreground md:col-span-2">Summary <span className="text-xs text-primary">Required</span><textarea className="mt-2 min-h-40 w-full rounded-md border border-line bg-muted px-3 py-2 text-sm text-foreground outline-none" value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} /></label>
          {save.error ? <p className="text-sm text-danger md:col-span-2">{(save.error as Error).message}</p> : null}
          <Button className="md:col-span-2" disabled={!form.summary || save.isPending} onClick={() => save.mutate()}><Save className="h-4 w-4" /> Save report</Button>
        </CardContent>
      </Card>
    </AppShell>
  );
}

function Field({ label, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-foreground">{label} <span className="text-xs text-primary">Required</span><span className="mt-2 block">{children}</span></label>;
}
