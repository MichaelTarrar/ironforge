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

export default function EditCoachDietPlanPage() {
  const params = useParams<{ planId: string }>();
  const router = useRouter();
  const detail = useQuery({ queryKey: ["coach-diet-plan", params.planId], queryFn: () => api<any>(`/api/coach/diet-plans/${params.planId}`) });
  const plan = detail.data?.plan;
  const [form, setForm] = React.useState<any>(null);
  React.useEffect(() => {
    if (plan && !form) {
      setForm({
        title: plan.title,
        startDate: plan.startDate.slice(0, 10),
        endDate: plan.endDate.slice(0, 10),
        caloriesTarget: plan.caloriesTarget,
        proteinGTarget: plan.proteinGTarget,
        carbsGTarget: plan.carbsGTarget ?? "",
        fatGTarget: plan.fatGTarget ?? "",
        completionThresholdPct: plan.completionThresholdPct,
        notes: plan.notes ?? "",
        durationLabel: plan.durationLabel,
        status: plan.status,
      });
    }
  }, [plan, form]);
  const save = useMutation({
    mutationFn: () => api(`/api/coach/diet-plans/${params.planId}`, { method: "PATCH", body: JSON.stringify({ ...form, caloriesTarget: Number(form.caloriesTarget), proteinGTarget: Number(form.proteinGTarget), carbsGTarget: form.carbsGTarget ? Number(form.carbsGTarget) : undefined, fatGTarget: form.fatGTarget ? Number(form.fatGTarget) : undefined, completionThresholdPct: Number(form.completionThresholdPct) }) }),
    onSuccess: () => router.push(`/coach/diet-plans/${params.planId}`),
  });
  if (!form) return <AppShell><p className="text-zinc-400">Loading diet plan...</p></AppShell>;
  return (
    <AppShell>
      <Link href={`/coach/diet-plans/${params.planId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Diet Plan</Link>
      <Badge className="mt-5">Edit diet plan</Badge>
      <h1 className="mt-3 text-4xl font-black">Edit Diet Plan</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle>Plan fields</CardTitle></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="Title" required><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
          <Field label="Status" required><Select value={form.status} options={["active", "completed", "archived", "cancelled"]} onChange={(value) => setForm({ ...form, status: value })} /></Field>
          <Field label="Start date" required><Input type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} /></Field>
          <Field label="End date" required><Input type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} /></Field>
          <Field label="Calories target" required><Input type="number" value={form.caloriesTarget} onChange={(event) => setForm({ ...form, caloriesTarget: event.target.value })} /></Field>
          <Field label="Protein target g" required><Input type="number" value={form.proteinGTarget} onChange={(event) => setForm({ ...form, proteinGTarget: event.target.value })} /></Field>
          <Field label="Carbs target g" helper="Optional"><Input type="number" value={form.carbsGTarget} onChange={(event) => setForm({ ...form, carbsGTarget: event.target.value })} /></Field>
          <Field label="Fat target g" helper="Optional"><Input type="number" value={form.fatGTarget} onChange={(event) => setForm({ ...form, fatGTarget: event.target.value })} /></Field>
          <Field label="Completion threshold %" required><Input type="number" value={form.completionThresholdPct} onChange={(event) => setForm({ ...form, completionThresholdPct: event.target.value })} /></Field>
          <Field label="Duration label" required><Select value={form.durationLabel} options={["1 month", "3 months", "6 months", "custom"]} onChange={(value) => setForm({ ...form, durationLabel: value })} /></Field>
          <label className="block text-sm font-medium text-zinc-200 md:col-span-2">Notes <span className="text-xs text-zinc-500">Optional</span><textarea className="mt-2 min-h-28 w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
          {save.error ? <p className="text-sm text-red-200 md:col-span-2">{(save.error as Error).message}</p> : null}
          <Button className="md:col-span-2" disabled={save.isPending} onClick={() => save.mutate()}><Save className="h-4 w-4" /> Save diet plan</Button>
        </CardContent>
      </Card>
    </AppShell>
  );
}

function Field({ label, helper, required, children }: { label: string; helper?: string; required?: boolean; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-zinc-200">{label} <span className={required ? "text-xs text-lime-200" : "text-xs text-zinc-500"}>{required ? "Required" : helper ?? "Optional"}</span><span className="mt-2 block">{children}</span></label>;
}

function Select({ value, options, onChange }: { value: string; options: string[]; onChange: (value: string) => void }) {
  return <select className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white" value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select>;
}
