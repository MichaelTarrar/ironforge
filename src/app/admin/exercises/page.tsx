"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, Pencil, Plus, Save, ShieldCheck, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

const blank = { name: "", aliasesText: "", primaryMuscle: "", secondaryMusclesText: "", equipment: "", movementPattern: "", forceType: "push", isBilateral: true, demoVideoUrl: "", isPremium: false, isVerified: true, isPublic: true };

export default function AdminExercisesPage() {
  const queryClient = useQueryClient();
  const [modal, setModal] = React.useState<"view" | "edit" | "new" | null>(null);
  const [selected, setSelected] = React.useState<any>(null);
  const [form, setForm] = React.useState<any>(blank);
  const data = useQuery({ queryKey: ["admin-exercises"], queryFn: () => api<any>("/api/admin/exercises") });
  const save = useMutation({
    mutationFn: () => modal === "new" ? api("/api/admin/exercises", { method: "POST", body: JSON.stringify(normalize(form)) }) : api(`/api/admin/exercises/${selected.exerciseId}`, { method: "PATCH", body: JSON.stringify(normalize(form)) }),
    onSuccess: () => {
      setModal(null);
      queryClient.invalidateQueries({ queryKey: ["admin-exercises"] });
    },
  });
  const remove = useMutation({ mutationFn: (exerciseId: string) => api(`/api/admin/exercises/${exerciseId}`, { method: "DELETE" }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-exercises"] }) });
  const verify = useMutation({ mutationFn: (exercise: any) => api(`/api/admin/exercises/${exercise.exerciseId}`, { method: "PATCH", body: JSON.stringify({ isVerified: !exercise.isVerified }) }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-exercises"] }) });
  return (
    <AppShell>
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div><Badge>Exercise moderation</Badge><h1 className="mt-3 text-4xl font-black">Exercises</h1><p className="mt-2 text-sm text-zinc-400">Add, edit, verify, approve, and flag premium exercise records.</p></div>
        <Button onClick={() => { setForm(blank); setSelected(null); setModal("new"); }}><Plus className="h-4 w-4" /> Add Exercise</Button>
      </div>
      <Card className="mt-6">
        <CardHeader><CardTitle>Exercise management</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table><THead><TR><TH>Exercise</TH><TH>Muscle</TH><TH>Equipment</TH><TH>Pattern</TH><TH>Access</TH><TH>Status</TH><TH>Actions</TH></TR></THead><TBody>{(data.data?.exercises ?? []).map((exercise: any) => <TR key={exercise.exerciseId}><TD>{exercise.name}</TD><TD>{exercise.primaryMuscle}</TD><TD>{exercise.equipment}</TD><TD>{exercise.movementPattern}</TD><TD><Badge>{exercise.isPremium ? "Premium" : "Free"}</Badge></TD><TD><Badge>{exercise.isVerified ? "Verified" : "Pending"}</Badge></TD><TD><div className="flex flex-wrap gap-2"><Button size="sm" variant="secondary" onClick={() => { setSelected(exercise); setModal("view"); }}><Eye className="h-4 w-4" /> View</Button><Button size="sm" variant="secondary" onClick={() => openEdit(exercise)}><Pencil className="h-4 w-4" /> Edit</Button><Button size="sm" variant="secondary" onClick={() => verify.mutate(exercise)}><ShieldCheck className="h-4 w-4" /> {exercise.isVerified ? "Unverify" : "Verify"}</Button><Button size="sm" variant="danger" onClick={() => confirm(`Delete ${exercise.name}?`) && remove.mutate(exercise.exerciseId)}><Trash2 className="h-4 w-4" /> Delete</Button></div></TD></TR>)}</TBody></Table>
        </CardContent>
      </Card>
      <Dialog open={Boolean(modal)} onOpenChange={(open) => !open && setModal(null)} title={modal === "view" ? "Exercise detail" : modal === "new" ? "Add exercise" : "Edit exercise"}>
        {modal === "view" ? <pre className="max-h-96 overflow-auto rounded-md border border-white/10 bg-black/30 p-3 text-xs text-zinc-300">{JSON.stringify(selected, null, 2)}</pre> : (
          <div className="max-h-[75vh] space-y-3 overflow-y-auto pr-1">
            <Field label="Name" required><Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="Aliases" helper="Optional, comma separated"><Input value={form.aliasesText} onChange={(event) => setForm({ ...form, aliasesText: event.target.value })} /></Field>
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Primary muscle" required><Input value={form.primaryMuscle} onChange={(event) => setForm({ ...form, primaryMuscle: event.target.value })} /></Field>
              <Field label="Secondary muscles" helper="Optional, comma separated"><Input value={form.secondaryMusclesText} onChange={(event) => setForm({ ...form, secondaryMusclesText: event.target.value })} /></Field>
              <Field label="Equipment" required><Input value={form.equipment} onChange={(event) => setForm({ ...form, equipment: event.target.value })} /></Field>
              <Field label="Movement pattern" required><Input value={form.movementPattern} onChange={(event) => setForm({ ...form, movementPattern: event.target.value })} /></Field>
              <Field label="Force type" required><Input value={form.forceType} onChange={(event) => setForm({ ...form, forceType: event.target.value })} /></Field>
              <Field label="Demo video URL" helper="Optional"><Input value={form.demoVideoUrl} onChange={(event) => setForm({ ...form, demoVideoUrl: event.target.value })} /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={form.isBilateral} onChange={(event) => setForm({ ...form, isBilateral: event.target.checked })} />Bilateral</label>
            <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={form.isPremium} onChange={(event) => setForm({ ...form, isPremium: event.target.checked })} />Premium</label>
            <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={form.isVerified} onChange={(event) => setForm({ ...form, isVerified: event.target.checked })} />Verified / approved</label>
            <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={form.isPublic} onChange={(event) => setForm({ ...form, isPublic: event.target.checked })} />Public</label>
            {save.error ? <p className="text-sm text-red-200">{(save.error as Error).message}</p> : null}
            <Button disabled={!form.name || !form.primaryMuscle || save.isPending} onClick={() => save.mutate()}><Save className="h-4 w-4" /> Save exercise</Button>
          </div>
        )}
      </Dialog>
    </AppShell>
  );

  function openEdit(exercise: any) {
    setSelected(exercise);
    setForm({ ...blank, ...exercise, aliasesText: (exercise.aliases ?? []).join(", "), secondaryMusclesText: (exercise.secondaryMuscles ?? []).join(", "), demoVideoUrl: exercise.demoVideoUrl ?? "" });
    setModal("edit");
  }
}

function normalize(form: any) {
  return {
    name: form.name,
    aliases: form.aliasesText.split(",").map((item: string) => item.trim()).filter(Boolean),
    primaryMuscle: form.primaryMuscle,
    secondaryMuscles: form.secondaryMusclesText.split(",").map((item: string) => item.trim()).filter(Boolean),
    equipment: form.equipment,
    movementPattern: form.movementPattern,
    forceType: form.forceType,
    isBilateral: form.isBilateral,
    demoVideoUrl: form.demoVideoUrl || "",
    isPremium: form.isPremium,
    isVerified: form.isVerified,
    isPublic: form.isPublic,
  };
}

function Field({ label, helper, required, children }: { label: string; helper?: string; required?: boolean; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-zinc-200">{label} <span className={required ? "text-xs text-lime-200" : "text-xs text-zinc-500"}>{required ? "Required" : helper ?? "Optional"}</span><span className="mt-2 block">{children}</span></label>;
}
