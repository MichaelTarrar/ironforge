"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Save } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { TrendChart } from "@/components/charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { formatNumber, todayIso } from "@/lib/utils";

export default function ProfilePage() {
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ["profile"], queryFn: () => api<any>("/api/profile") });
  const metrics = useQuery({ queryKey: ["body-metrics"], queryFn: () => api<any>("/api/body-metrics") });
  const [profileForm, setProfileForm] = React.useState<Partial<Record<"displayName" | "biologicalSex" | "heightCm" | "primaryGoal" | "experienceLevel" | "availableDaysPerWeek" | "trainingAgeYears" | "injuryNotes" | "availableEquipment", string>>>({});
  const [metricForm, setMetricForm] = React.useState({ recordedAt: todayIso(), weightKg: "", bodyFatPct: "", waistCm: "", notes: "" });
  const profileData = profile.data?.profile;
  const profileValues = {
    displayName: profileForm.displayName ?? profileData?.displayName ?? "",
    biologicalSex: profileForm.biologicalSex ?? profileData?.biologicalSex ?? "",
    heightCm: profileForm.heightCm ?? (profileData?.heightCm ? String(profileData.heightCm) : ""),
    primaryGoal: profileForm.primaryGoal ?? profileData?.athleteProfile?.primaryGoal ?? "hypertrophy",
    experienceLevel: profileForm.experienceLevel ?? profileData?.athleteProfile?.experienceLevel ?? "beginner",
    availableDaysPerWeek: profileForm.availableDaysPerWeek ?? String(profileData?.athleteProfile?.availableDaysPerWeek ?? 4),
    trainingAgeYears: profileForm.trainingAgeYears ?? String(profileData?.athleteProfile?.trainingAgeYears ?? 0),
    injuryNotes: profileForm.injuryNotes ?? profileData?.athleteProfile?.injuryNotes ?? "",
    availableEquipment: profileForm.availableEquipment ?? (profileData?.athleteProfile?.availableEquipment ?? []).join(", "),
  };

  const saveProfile = useMutation({
    mutationFn: () => api("/api/profile", {
      method: "PATCH",
      body: JSON.stringify({
        ...profileValues,
        heightCm: profileValues.heightCm ? Number(profileValues.heightCm) : undefined,
        availableDaysPerWeek: Number(profileValues.availableDaysPerWeek),
        trainingAgeYears: Number(profileValues.trainingAgeYears),
        availableEquipment: profileValues.availableEquipment.split(",").map((item: string) => item.trim()).filter(Boolean),
      }),
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["profile"] }),
  });
  const addMetric = useMutation({
    mutationFn: () => api("/api/body-metrics", {
      method: "POST",
      body: JSON.stringify({
        recordedAt: metricForm.recordedAt,
        weightKg: metricForm.weightKg ? Number(metricForm.weightKg) : undefined,
        bodyFatPct: metricForm.bodyFatPct ? Number(metricForm.bodyFatPct) : undefined,
        waistCm: metricForm.waistCm ? Number(metricForm.waistCm) : undefined,
        notes: metricForm.notes || undefined,
      }),
    }),
    onSuccess: () => {
      setMetricForm({ recordedAt: todayIso(), weightKg: "", bodyFatPct: "", waistCm: "", notes: "" });
      queryClient.invalidateQueries({ queryKey: ["body-metrics"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
  const trend = (metrics.data?.metrics ?? []).map((metric: any) => ({ label: new Date(metric.recordedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }), value: metric.weightKg }));

  return (
    <AppShell>
      <Badge>Account + athletic profile</Badge>
      <h1 className="mt-3 text-4xl font-black">Profile</h1>
      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_0.9fr]">
        <Card>
          <CardHeader><CardTitle>Account details</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <ReadOnly label="Email address" value={profile.data?.profile?.email ?? ""} />
            <ReadOnly label="Username" value={profile.data?.profile?.username ? `@${profile.data.profile.username}` : ""} />
            <Field label="Display name" required><Input value={profileValues.displayName} onChange={(event) => setProfileForm({ ...profileForm, displayName: event.target.value })} placeholder="Display name" /></Field>
            <Field label="Biological sex" required><Input value={profileValues.biologicalSex} onChange={(event) => setProfileForm({ ...profileForm, biologicalSex: event.target.value })} placeholder="male, female, prefer not to say" /></Field>
            <Field label="Height in cm" required><Input type="number" value={profileValues.heightCm} onChange={(event) => setProfileForm({ ...profileForm, heightCm: event.target.value })} /></Field>
            <Field label="Training age in years" required><Input type="number" value={profileValues.trainingAgeYears} onChange={(event) => setProfileForm({ ...profileForm, trainingAgeYears: event.target.value })} /></Field>
            <Field label="Primary fitness goal" required><Input value={profileValues.primaryGoal} onChange={(event) => setProfileForm({ ...profileForm, primaryGoal: event.target.value })} /></Field>
            <Field label="Experience level" required><Input value={profileValues.experienceLevel} onChange={(event) => setProfileForm({ ...profileForm, experienceLevel: event.target.value })} /></Field>
            <Field label="Available training days per week" required><Input type="number" min={1} max={7} value={profileValues.availableDaysPerWeek} onChange={(event) => setProfileForm({ ...profileForm, availableDaysPerWeek: event.target.value })} /></Field>
            <Field label="Available equipment" helper="Optional, comma separated"><Input value={profileValues.availableEquipment} onChange={(event) => setProfileForm({ ...profileForm, availableEquipment: event.target.value })} placeholder="barbell, dumbbell, cable" /></Field>
            <label className="block text-sm font-medium text-zinc-200 md:col-span-2">
              Injury notes <span className="text-xs text-zinc-500">Optional</span>
              <textarea className="mt-2 min-h-24 w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none" value={profileValues.injuryNotes} onChange={(event) => setProfileForm({ ...profileForm, injuryNotes: event.target.value })} />
            </label>
            {saveProfile.error ? <p className="text-sm text-red-200 md:col-span-2">{(saveProfile.error as Error).message}</p> : null}
            <Button className="md:col-span-2" disabled={saveProfile.isPending} onClick={() => saveProfile.mutate()}><Save className="h-4 w-4" /> Save profile</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Add Weight Entry</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Field label="Metric date" required><Input type="date" value={metricForm.recordedAt} onChange={(event) => setMetricForm({ ...metricForm, recordedAt: event.target.value })} /></Field>
            <Field label="Weight in kg" required><Input type="number" value={metricForm.weightKg} onChange={(event) => setMetricForm({ ...metricForm, weightKg: event.target.value })} placeholder="82.4" /></Field>
            <Field label="Body fat percentage" helper="Optional"><Input type="number" value={metricForm.bodyFatPct} onChange={(event) => setMetricForm({ ...metricForm, bodyFatPct: event.target.value })} /></Field>
            <Field label="Waist in cm" helper="Optional"><Input type="number" value={metricForm.waistCm} onChange={(event) => setMetricForm({ ...metricForm, waistCm: event.target.value })} /></Field>
            <Field label="Notes" helper="Optional"><Input value={metricForm.notes} onChange={(event) => setMetricForm({ ...metricForm, notes: event.target.value })} placeholder="Morning fasted check-in" /></Field>
            <Button disabled={!metricForm.weightKg || addMetric.isPending} onClick={() => addMetric.mutate()}><Plus className="h-4 w-4" /> Add Weight Entry</Button>
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader><CardTitle>Weight trend</CardTitle></CardHeader>
          <CardContent>{trend.length ? <TrendChart data={trend} /> : <p className="text-sm text-zinc-400">No body metric history yet.</p>}</CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Body metric history</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <THead><TR><TH>Date</TH><TH>Weight (kg)</TH><TH>Body fat (%)</TH><TH>Waist (cm)</TH><TH>Notes</TH></TR></THead>
              <TBody>
                {(metrics.data?.metrics ?? []).slice().reverse().map((metric: any) => (
                  <TR key={metric.metricId}><TD>{new Date(metric.recordedAt).toLocaleDateString()}</TD><TD>{formatNumber(metric.weightKg, 1)}</TD><TD>{formatNumber(metric.bodyFatPct, 1)}</TD><TD>{formatNumber(metric.waistCm, 1)}</TD><TD>{metric.notes ?? ""}</TD></TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function Field({ label, helper, required, children }: { label: string; helper?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-zinc-200">
      {label} <span className={required ? "text-xs text-lime-200" : "text-xs text-zinc-500"}>{required ? "Required" : helper ?? "Optional"}</span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm font-medium text-zinc-200">{label}</p>
      <p className="mt-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-zinc-300">{value || "Not set"}</p>
    </div>
  );
}
