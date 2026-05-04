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

const blank = { name: "", brand: "", barcode: "", servingSizeG: 100, calories: 0, proteinG: 0, carbohydratesG: 0, fatG: 0, fiberG: "", sugarG: "", sodiumMg: "", isVerified: true, isPublic: true, dataSource: "admin" };

export default function AdminFoodsPage() {
  const queryClient = useQueryClient();
  const [modal, setModal] = React.useState<"view" | "edit" | "new" | null>(null);
  const [selected, setSelected] = React.useState<any>(null);
  const [form, setForm] = React.useState<any>(blank);
  const data = useQuery({ queryKey: ["admin-foods"], queryFn: () => api<any>("/api/admin/foods") });
  const save = useMutation({
    mutationFn: () => {
      const payload = normalize(form);
      return modal === "new" ? api("/api/admin/foods", { method: "POST", body: JSON.stringify(payload) }) : api(`/api/admin/foods/${selected.foodId}`, { method: "PATCH", body: JSON.stringify(payload) });
    },
    onSuccess: () => {
      setModal(null);
      queryClient.invalidateQueries({ queryKey: ["admin-foods"] });
    },
  });
  const remove = useMutation({ mutationFn: (foodId: string) => api(`/api/admin/foods/${foodId}`, { method: "DELETE" }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-foods"] }) });
  const verify = useMutation({ mutationFn: (food: any) => api(`/api/admin/foods/${food.foodId}`, { method: "PATCH", body: JSON.stringify({ isVerified: !food.isVerified }) }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-foods"] }) });
  return (
    <AppShell>
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div><Badge>Food moderation</Badge><h1 className="mt-3 text-4xl font-black">Foods</h1><p className="mt-2 text-sm text-zinc-400">Add, edit, verify, and remove food database records.</p></div>
        <Button onClick={() => { setForm(blank); setSelected(null); setModal("new"); }}><Plus className="h-4 w-4" /> Add Food</Button>
      </div>
      <Card className="mt-6">
        <CardHeader><CardTitle>Food management</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table><THead><TR><TH>Food</TH><TH>Brand</TH><TH>Serving</TH><TH>Calories</TH><TH>Macros</TH><TH>Status</TH><TH>Actions</TH></TR></THead><TBody>{(data.data?.foods ?? []).map((food: any) => <TR key={food.foodId}><TD>{food.name}</TD><TD>{food.brand ?? ""}</TD><TD>{food.servingSizeG}g</TD><TD>{food.calories}</TD><TD>P {food.proteinG} C {food.carbohydratesG} F {food.fatG}</TD><TD><Badge>{food.isVerified ? "Verified" : "Pending"}</Badge></TD><TD><div className="flex flex-wrap gap-2"><Button size="sm" variant="secondary" onClick={() => { setSelected(food); setModal("view"); }}><Eye className="h-4 w-4" /> View</Button><Button size="sm" variant="secondary" onClick={() => openEdit(food)}><Pencil className="h-4 w-4" /> Edit</Button><Button size="sm" variant="secondary" onClick={() => verify.mutate(food)}><ShieldCheck className="h-4 w-4" /> {food.isVerified ? "Unverify" : "Verify"}</Button><Button size="sm" variant="danger" onClick={() => confirm(`Delete ${food.name}?`) && remove.mutate(food.foodId)}><Trash2 className="h-4 w-4" /> Delete</Button></div></TD></TR>)}</TBody></Table>
        </CardContent>
      </Card>
      <Dialog open={Boolean(modal)} onOpenChange={(open) => !open && setModal(null)} title={modal === "view" ? "Food detail" : modal === "new" ? "Add food" : "Edit food"}>
        {modal === "view" ? <pre className="max-h-96 overflow-auto rounded-md border border-white/10 bg-black/30 p-3 text-xs text-zinc-300">{JSON.stringify(selected, null, 2)}</pre> : (
          <div className="max-h-[75vh] space-y-3 overflow-y-auto pr-1">
            <Field label="Name" required><Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="Brand" helper="Optional"><Input value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} /></Field>
            <Field label="Barcode" helper="Optional"><Input value={form.barcode} onChange={(event) => setForm({ ...form, barcode: event.target.value })} /></Field>
            <div className="grid gap-2 sm:grid-cols-2">{(["servingSizeG", "calories", "proteinG", "carbohydratesG", "fatG", "fiberG", "sugarG", "sodiumMg"] as const).map((key) => <Field key={key} label={`${key} ${unit(key)}`} required={["servingSizeG", "calories", "proteinG", "carbohydratesG", "fatG"].includes(key)}><Input type="number" value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} /></Field>)}</div>
            <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={form.isVerified} onChange={(event) => setForm({ ...form, isVerified: event.target.checked })} />Verified</label>
            <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={form.isPublic} onChange={(event) => setForm({ ...form, isPublic: event.target.checked })} />Public</label>
            {save.error ? <p className="text-sm text-red-200">{(save.error as Error).message}</p> : null}
            <Button disabled={!form.name || save.isPending} onClick={() => save.mutate()}><Save className="h-4 w-4" /> Save food</Button>
          </div>
        )}
      </Dialog>
    </AppShell>
  );

  function openEdit(food: any) {
    setSelected(food);
    setForm({ ...blank, ...food, fiberG: food.fiberG ?? "", sugarG: food.sugarG ?? "", sodiumMg: food.sodiumMg ?? "", barcode: food.barcode ?? "", brand: food.brand ?? "" });
    setModal("edit");
  }
}

function normalize(form: any) {
  return {
    ...form,
    servingSizeG: Number(form.servingSizeG),
    calories: Number(form.calories),
    proteinG: Number(form.proteinG),
    carbohydratesG: Number(form.carbohydratesG),
    fatG: Number(form.fatG),
    fiberG: form.fiberG === "" ? undefined : Number(form.fiberG),
    sugarG: form.sugarG === "" ? undefined : Number(form.sugarG),
    sodiumMg: form.sodiumMg === "" ? undefined : Number(form.sodiumMg),
  };
}

function unit(key: string) {
  if (key.endsWith("G")) return "(g)";
  if (key.endsWith("Mg")) return "(mg)";
  return "";
}

function Field({ label, helper, required, children }: { label: string; helper?: string; required?: boolean; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-zinc-200">{label} <span className={required ? "text-xs text-lime-200" : "text-xs text-zinc-500"}>{required ? "Required" : helper ?? "Optional"}</span><span className="mt-2 block">{children}</span></label>;
}
