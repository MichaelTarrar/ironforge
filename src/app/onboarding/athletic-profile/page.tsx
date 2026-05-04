"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/client-api";
import { todayIso } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const goals = ["hypertrophy", "strength", "fat loss", "recomposition", "endurance", "sport performance"];
const levels = ["beginner", "novice", "intermediate", "advanced"];
const equipmentOptions = ["barbell", "dumbbell", "cable", "machine", "bodyweight", "cardio machines"];

export default function AthleticProfileOnboardingPage() {
  const router = useRouter();
  const [form, setForm] = React.useState({
    heightCm: "",
    currentWeightKg: "",
    primaryGoal: "hypertrophy",
    experienceLevel: "beginner",
    availableDaysPerWeek: "4",
    trainingAgeYears: "0",
    biologicalSex: "",
    bodyFatPct: "",
    injuryNotes: "",
    waistCm: "",
    notes: "",
    availableEquipment: ["barbell", "dumbbell"],
  });
  const submit = useMutation({
    mutationFn: () => api<{ token: string }>("/api/onboarding/athletic-profile", {
      method: "POST",
      body: JSON.stringify({
        ...form,
        heightCm: Number(form.heightCm),
        currentWeightKg: Number(form.currentWeightKg),
        availableDaysPerWeek: Number(form.availableDaysPerWeek),
        trainingAgeYears: Number(form.trainingAgeYears),
        bodyFatPct: form.bodyFatPct ? Number(form.bodyFatPct) : undefined,
        waistCm: form.waistCm ? Number(form.waistCm) : undefined,
      }),
    }),
    onSuccess: (data) => {
      localStorage.setItem("ironforge_token", data.token);
      router.push("/dashboard");
    },
  });

  function toggleEquipment(item: string) {
    setForm((current) => ({
      ...current,
      availableEquipment: current.availableEquipment.includes(item)
        ? current.availableEquipment.filter((value) => value !== item)
        : [...current.availableEquipment, item],
    }));
  }

  return (
    <main className="forge-bg min-h-screen px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Platform</Link>
        <Badge>Mandatory onboarding</Badge>
        <h1 className="mt-3 text-4xl font-black">Athletic profile</h1>
        <p className="mt-2 text-zinc-400">Complete these required fields before entering the dashboard. Today’s first body metric will be recorded for {todayIso()}.</p>
        <Card className="mt-6">
          <CardHeader><CardTitle>Training baseline</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Height in cm" required><Input type="number" value={form.heightCm} onChange={(event) => setForm({ ...form, heightCm: event.target.value })} placeholder="183" /></Field>
              <Field label="Current weight in kg" required><Input type="number" value={form.currentWeightKg} onChange={(event) => setForm({ ...form, currentWeightKg: event.target.value })} placeholder="82.5" /></Field>
              <Field label="Primary fitness goal" required><Select value={form.primaryGoal} onChange={(value) => setForm({ ...form, primaryGoal: value })} options={goals} /></Field>
              <Field label="Experience level" required><Select value={form.experienceLevel} onChange={(value) => setForm({ ...form, experienceLevel: value })} options={levels} /></Field>
              <Field label="Available training days per week" required><Input type="number" min={1} max={7} value={form.availableDaysPerWeek} onChange={(event) => setForm({ ...form, availableDaysPerWeek: event.target.value })} placeholder="4" /></Field>
              <Field label="Training age in years" required><Input type="number" min={0} value={form.trainingAgeYears} onChange={(event) => setForm({ ...form, trainingAgeYears: event.target.value })} placeholder="2" /></Field>
              <Field label="Biological sex" required><Select value={form.biologicalSex} onChange={(value) => setForm({ ...form, biologicalSex: value })} options={["", "male", "female", "intersex", "prefer not to say"]} labels={["Select", "Male", "Female", "Intersex", "Prefer not to say"]} /></Field>
              <Field label="Body fat percentage" helper="Optional if you know it"><Input type="number" value={form.bodyFatPct} onChange={(event) => setForm({ ...form, bodyFatPct: event.target.value })} placeholder="16" /></Field>
              <Field label="Waist measurement in cm" helper="Optional"><Input type="number" value={form.waistCm} onChange={(event) => setForm({ ...form, waistCm: event.target.value })} placeholder="82" /></Field>
            </div>

            <div>
              <p className="text-sm font-medium text-zinc-200">Available equipment <span className="text-xs text-zinc-500">Optional</span></p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {equipmentOptions.map((item) => (
                  <label key={item} className="flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-zinc-300">
                    <input type="checkbox" checked={form.availableEquipment.includes(item)} onChange={() => toggleEquipment(item)} />
                    {item}
                  </label>
                ))}
              </div>
            </div>

            <TextArea label="Injury notes" helper="Optional" value={form.injuryNotes} onChange={(value) => setForm({ ...form, injuryNotes: value })} placeholder="Shoulder irritation on deep dips" />
            <TextArea label="General notes" helper="Optional" value={form.notes} onChange={(value) => setForm({ ...form, notes: value })} placeholder="Morning weigh-ins, night shift schedule, equipment limits" />
            {submit.error ? <p className="rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{(submit.error as Error).message}</p> : null}
            <Button disabled={submit.isPending || !form.heightCm || !form.currentWeightKg || !form.biologicalSex} onClick={() => submit.mutate()}>
              <CheckCircle2 className="h-4 w-4" /> {submit.isPending ? "Saving..." : "Complete onboarding"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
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

function Select({ value, options, labels, onChange }: { value: string; options: string[]; labels?: string[]; onChange: (value: string) => void }) {
  return (
    <select className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white" value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((option, index) => <option key={`${option}-${index}`} value={option}>{labels?.[index] ?? option}</option>)}
    </select>
  );
}

function TextArea({ label, helper, value, placeholder, onChange }: { label: string; helper: string; value: string; placeholder: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm font-medium text-zinc-200">
      {label} <span className="text-xs text-zinc-500">{helper}</span>
      <textarea className="mt-2 min-h-24 w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-lime-300/70 focus:ring-2 focus:ring-lime-300/15" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}
