"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, Pencil, Plus, Save } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { todayIso } from "@/lib/utils";

export default function CoachReportsPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [selectedReport, setSelectedReport] = React.useState<any>(null);
  const [form, setForm] = React.useState({ clientUserId: "", title: "Weekly progress report", reportType: "progress", summary: "", startDate: todayIso(), endDate: todayIso() });
  const clients = useQuery({ queryKey: ["coach-clients"], queryFn: () => api<any>("/api/coach/clients") });
  const reports = useQuery({ queryKey: ["coach-reports"], queryFn: () => api<any>("/api/coach/reports") });
  const create = useMutation({
    mutationFn: () => api("/api/coach/reports", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: ["coach-reports"] });
    },
  });
  const activeClients = clients.data?.clients ?? [];
  return (
    <AppShell>
      <Link href="/coach" className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Back to Coach Dashboard</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl tracking-wide sm:text-5xl">Reports</h1>
          <p className="mt-2 text-sm text-soft">Create and review relationship-backed client progress summaries.</p>
        </div>
        <Button onClick={() => { setForm((current) => ({ ...current, clientUserId: activeClients[0]?.client?.userId ?? "" })); setOpen(true); }}><Plus className="h-4 w-4" /> New Report</Button>
      </div>
      <Card className="mt-6">
        <CardHeader><CardTitle>Report library</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Title</TH><TH>Client</TH><TH>Type</TH><TH>Date range</TH><TH>Summary</TH><TH>Actions</TH></TR></THead>
            <TBody>
              {(reports.data?.reports ?? []).map((report: any) => <TR key={report.reportId}><TD>{report.title}</TD><TD>{report.client?.displayName}</TD><TD>{report.reportType}</TD><TD>{new Date(report.startDate).toLocaleDateString()} to {new Date(report.endDate).toLocaleDateString()}</TD><TD>{report.summary.slice(0, 80)}</TD><TD><div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setSelectedReport(report)}><Eye className="h-4 w-4" /> View Details</Button><Link href={`/coach/reports/${report.reportId}`}><Button size="sm" variant="secondary">Open</Button></Link><Link href={`/coach/reports/${report.reportId}/edit`}><Button size="sm" variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link></div></TD></TR>)}
              {reports.isLoading ? <TR><TD colSpan={6}>Loading reports...</TD></TR> : null}
              {!reports.isLoading && !(reports.data?.reports ?? []).length ? <TR><TD colSpan={6}>No reports yet.</TD></TR> : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
      <Dialog open={open} onOpenChange={setOpen} title="Create report">
        <div className="space-y-4">
          <Field label="Client" required><Select value={form.clientUserId} options={activeClients.map((relationship: any) => relationship.client.userId)} labels={activeClients.map((relationship: any) => relationship.client.displayName)} onChange={(value) => setForm({ ...form, clientUserId: value })} /></Field>
          <Field label="Title" required><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
          <Field label="Report type" required><Input value={form.reportType} onChange={(event) => setForm({ ...form, reportType: event.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Start date" required><Input type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} /></Field>
            <Field label="End date" required><Input type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} /></Field>
          </div>
          <label className="block text-sm font-medium text-foreground">Summary <span className="text-xs text-primary">Required</span><textarea className="mt-2 min-h-28 w-full rounded-md border border-line bg-muted px-3 py-2 text-sm text-foreground outline-none" value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} /></label>
          {create.error ? <p className="text-sm text-danger">{(create.error as Error).message}</p> : null}
          <Button disabled={!form.clientUserId || !form.summary || create.isPending} onClick={() => create.mutate()}><Save className="h-4 w-4" /> Save report</Button>
        </div>
      </Dialog>
      <Dialog open={Boolean(selectedReport)} onOpenChange={(show) => !show && setSelectedReport(null)} title="Report details">
        {selectedReport ? (
          <div className="space-y-3 text-sm text-soft">
            <p className="text-lg font-semibold text-foreground">{selectedReport.title}</p>
            <p><span className="text-soft">Client:</span> {selectedReport.client?.displayName}</p>
            <p><span className="text-soft">Type:</span> {selectedReport.reportType}</p>
            <p><span className="text-soft">Date range:</span> {new Date(selectedReport.startDate).toLocaleDateString()} to {new Date(selectedReport.endDate).toLocaleDateString()}</p>
            <p><span className="text-soft">Summary:</span> {selectedReport.summary}</p>
          </div>
        ) : null}
      </Dialog>
    </AppShell>
  );
}

function Field({ label, helper, required, children }: { label: string; helper?: string; required?: boolean; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-foreground">{label} <span className={required ? "text-xs text-primary" : "text-xs text-soft"}>{required ? "Required" : helper ?? "Optional"}</span><span className="mt-2 block">{children}</span></label>;
}

function Select({ value, options, labels, onChange }: { value: string; options: string[]; labels?: string[]; onChange: (value: string) => void }) {
  return <select className="h-10 w-full rounded-md border border-line bg-muted px-3 text-sm text-foreground" value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option, index) => <option key={option} value={option}>{labels?.[index] ?? option}</option>)}</select>;
}
