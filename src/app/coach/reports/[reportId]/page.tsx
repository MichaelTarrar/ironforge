"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/client-api";

export default function CoachReportDetailPage() {
  const params = useParams<{ reportId: string }>();
  const detail = useQuery({ queryKey: ["coach-report", params.reportId], queryFn: () => api<any>(`/api/coach/reports/${params.reportId}`) });
  const report = detail.data?.report;
  return (
    <AppShell>
      <Link href="/coach/reports" className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Back to Reports</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-4xl tracking-wide sm:text-5xl">{report?.title ?? "Report"}</h1><p className="mt-2 text-sm text-soft">{report?.client?.displayName} - {report?.reportType}</p></div>
        {report ? <Link href={`/coach/reports/${report.reportId}/edit`}><Button variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link> : null}
      </div>
      <Card className="mt-6">
        <CardHeader><CardTitle>{report?.startDate ? new Date(report.startDate).toLocaleDateString() : ""} to {report?.endDate ? new Date(report.endDate).toLocaleDateString() : ""}</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm text-soft">
          <p>{report?.summary}</p>
          {report?.data ? <pre className="overflow-auto rounded-md border border-line bg-muted p-3 text-xs">{JSON.stringify(report.data, null, 2)}</pre> : null}
        </CardContent>
      </Card>
    </AppShell>
  );
}
