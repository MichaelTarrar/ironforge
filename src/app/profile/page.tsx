"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Circle, Plus, Save, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { TrendChart } from "@/components/charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { roleHomePath } from "@/lib/access-control";
import { passwordRules } from "@/lib/validators";
import { formatNumber, todayIso } from "@/lib/utils";

export default function ProfilePage() {
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<any>("/api/auth/me") });
  const profile = useQuery({ queryKey: ["profile"], queryFn: () => api<any>("/api/profile") });
  const metrics = useQuery({ queryKey: ["body-metrics"], queryFn: () => api<any>("/api/body-metrics") });
  const [profileForm, setProfileForm] = React.useState<Partial<Record<"displayName" | "username" | "email" | "biologicalSex" | "heightCm" | "primaryGoal" | "experienceLevel" | "availableDaysPerWeek" | "trainingAgeYears" | "injuryNotes" | "availableEquipment", string>>>({});
  const [metricForm, setMetricForm] = React.useState({ recordedAt: todayIso(), weightKg: "", bodyFatPct: "", waistCm: "", notes: "" });
  const [passwordForm, setPasswordForm] = React.useState({ currentPassword: "", newPassword: "", confirmNewPassword: "" });
  const profileData = profile.data?.profile;
  const profileValues = {
    displayName: profileForm.displayName ?? profileData?.displayName ?? "",
    username: profileForm.username ?? profileData?.username ?? "",
    email: profileForm.email ?? profileData?.email ?? "",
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
  const changePassword = useMutation({
    mutationFn: () => api("/api/profile/change-password", { method: "POST", body: JSON.stringify(passwordForm) }),
    onSuccess: () => setPasswordForm({ currentPassword: "", newPassword: "", confirmNewPassword: "" }),
  });
  const trend = (metrics.data?.metrics ?? []).map((metric: any) => ({ label: new Date(metric.recordedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }), value: metric.weightKg }));
  const roles = me.data?.user?.roles ?? [];
  const isManagement = roles.includes("admin") || roles.includes("coach");

  if (isManagement) {
    return (
      <AppShell>
        <Badge>Manager account</Badge>
        <h1 className="mt-3 text-4xl font-black">Profile</h1>
        <p className="mt-3 text-sm text-zinc-300">Coaches and admins are manager-only accounts in Option B. Personal tracking is disabled in this workspace.</p>
        <Link href={roleHomePath(me.data?.user)}><Button className="mt-4">Go to manager dashboard</Button></Link>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Badge>Account + athletic profile</Badge>
      <h1 className="mt-3 text-4xl font-black">Profile</h1>
      <p className="mt-2 text-sm text-zinc-400">Manage your athlete profile, body metrics, subscription details, and account security.</p>
      <PlanDetails profile={profileData} />
      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_0.9fr]">
        <Card>
          <CardHeader><CardTitle>Account details</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Email address" required><Input type="email" value={profileValues.email} onChange={(event) => setProfileForm({ ...profileForm, email: event.target.value })} placeholder="you@example.com" /></Field>
            <Field label="Username" required><Input value={profileValues.username} onChange={(event) => setProfileForm({ ...profileForm, username: event.target.value })} placeholder="ironathlete" /></Field>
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

      <Card className="mt-4">
        <CardHeader><CardTitle><ShieldCheck className="mr-2 inline h-5 w-5 text-lime-200" />Change password</CardTitle></CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="space-y-4">
            <Field label="Current password" required><Input type="password" autoComplete="current-password" value={passwordForm.currentPassword} onChange={(event) => setPasswordForm({ ...passwordForm, currentPassword: event.target.value })} /></Field>
            <Field label="New password" required><Input type="password" autoComplete="new-password" value={passwordForm.newPassword} onChange={(event) => setPasswordForm({ ...passwordForm, newPassword: event.target.value })} /></Field>
            <Field label="Confirm new password" required><Input type="password" autoComplete="new-password" value={passwordForm.confirmNewPassword} onChange={(event) => setPasswordForm({ ...passwordForm, confirmNewPassword: event.target.value })} /></Field>
            {passwordForm.confirmNewPassword && passwordForm.newPassword !== passwordForm.confirmNewPassword ? <p className="text-sm text-amber-100">Passwords do not match</p> : null}
            {changePassword.error ? <p className="rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{(changePassword.error as Error).message}</p> : null}
            {changePassword.isSuccess ? <p className="rounded-md border border-lime-300/30 bg-lime-300/10 p-3 text-sm text-lime-200">Password updated successfully.</p> : null}
            <Button disabled={!passwordForm.currentPassword || !passwordForm.newPassword || passwordForm.newPassword !== passwordForm.confirmNewPassword || changePassword.isPending} onClick={() => changePassword.mutate()}>
              <Save className="h-4 w-4" /> {changePassword.isPending ? "Saving..." : "Update password"}
            </Button>
          </div>
          <div className="rounded-md border border-white/10 bg-black/25 p-4">
            <p className="text-sm font-semibold text-zinc-200">Password rules</p>
            <div className="mt-3 grid gap-2 text-sm">
              {passwordRules.map((rule) => {
                const passed = rule.test(passwordForm.newPassword);
                const Icon = passed ? CheckCircle2 : Circle;
                return <span key={rule.key} className={passed ? "flex items-center gap-2 text-lime-200" : "flex items-center gap-2 text-zinc-400"}><Icon className="h-4 w-4" />{rule.label}</span>;
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    </AppShell>
  );
}

function PlanDetails({ profile }: { profile: any }) {
  const subscription = profile?.subscriptions?.[0];
  const planName = subscription?.plan?.name ?? (profile?.subscriptionStatus === "free" ? "Free plan" : profile?.subscriptionStatus ?? "Free plan");
  const status = subscription?.status ?? profile?.subscriptionStatus ?? "free";
  const startedAt = subscription?.startedAt ? new Date(subscription.startedAt).toLocaleDateString() : "Not available";
  const expiresAt = subscription?.currentPeriodEnd ?? profile?.subscriptionExpiresAt;
  return (
    <Card className="mt-6">
      <CardHeader><CardTitle>Subscription details</CardTitle></CardHeader>
      <CardContent className="grid gap-3 text-sm text-zinc-300 sm:grid-cols-2 lg:grid-cols-4">
        <ReadOnly label="Current plan" value={planName} />
        <ReadOnly label="Subscription status" value={status} />
        <ReadOnly label="Start date" value={startedAt} />
        <ReadOnly label="Expiry date" value={expiresAt ? new Date(expiresAt).toLocaleDateString() : "No expiry set"} />
        <Link href="/profile/subscription"><Button variant="secondary">Request / Manage Plan</Button></Link>
      </CardContent>
    </Card>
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
