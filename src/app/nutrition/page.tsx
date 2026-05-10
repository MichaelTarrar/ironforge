"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Pencil, Plus, Search, Soup, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { MacroChart } from "@/components/charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { roleHomePath } from "@/lib/access-control";
import { formatNumber, todayIso } from "@/lib/utils";

const mealSlots = ["breakfast", "lunch", "dinner", "snack", "pre-workout", "post-workout", "custom"];
const blankFood = { name: "", brand: "", servingSizeG: 100, calories: 0, proteinG: 0, carbohydratesG: 0, fatG: 0, fiberG: "", sugarG: "", sodiumMg: "", notes: "" };

export default function NutritionPage() {
  const queryClient = useQueryClient();
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<any>(null);
  const [date, setDate] = React.useState(todayIso());
  const [quantityG, setQuantityG] = React.useState(150);
  const [mealSlot, setMealSlot] = React.useState("lunch");
  const [mealTime, setMealTime] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [foodModal, setFoodModal] = React.useState(false);
  const [foodEditId, setFoodEditId] = React.useState<string | null>(null);
  const [foodForm, setFoodForm] = React.useState(blankFood);
  const [editingLog, setEditingLog] = React.useState<any>(null);
  const [logMacros, setLogMacros] = React.useState({ caloriesLogged: 0, proteinLogged: 0, carbsLogged: 0, fatLogged: 0 });

  const me = useQuery({ queryKey: ["me"], queryFn: () => api<any>("/api/auth/me") });
  const foods = useQuery({ queryKey: ["foods", query], queryFn: () => api<any>(`/api/foods?query=${encodeURIComponent(query)}`) });
  const summary = useQuery({ queryKey: ["nutrition", date], queryFn: () => api<any>(`/api/nutrition/summary?date=${date}`) });
  const assigned = useQuery({ queryKey: ["assigned-plan", date], queryFn: () => api<any>(`/api/nutrition/assigned-plan?date=${date}`) });

  const computed = calculate(selected, quantityG);
  React.useEffect(() => {
    setLogMacros(computed);
  }, [computed.caloriesLogged, computed.proteinLogged, computed.carbsLogged, computed.fatLogged]);

  const logMeal = useMutation({
    mutationFn: () => api("/api/nutrition/logs", { method: "POST", body: JSON.stringify({ logDate: date, mealSlot, foodId: selected.foodId, quantityG, ...logMacros, mealTime: mealTime || undefined, notes: notes || undefined }) }),
    onSuccess: () => refreshNutrition(queryClient),
  });
  const saveFood = useMutation({
    mutationFn: () => api(foodEditId ? `/api/foods/${foodEditId}` : "/api/foods", {
      method: foodEditId ? "PATCH" : "POST",
      body: JSON.stringify({
        ...foodForm,
        servingSizeG: Number(foodForm.servingSizeG),
        calories: Number(foodForm.calories),
        proteinG: Number(foodForm.proteinG),
        carbohydratesG: Number(foodForm.carbohydratesG),
        fatG: Number(foodForm.fatG),
        fiberG: foodForm.fiberG === "" ? undefined : Number(foodForm.fiberG),
        sugarG: foodForm.sugarG === "" ? undefined : Number(foodForm.sugarG),
        sodiumMg: foodForm.sodiumMg === "" ? undefined : Number(foodForm.sodiumMg),
      }),
    }),
    onSuccess: (data: any) => {
      setFoodModal(false);
      setFoodEditId(null);
      setFoodForm(blankFood);
      setSelected(data.food);
      queryClient.invalidateQueries({ queryKey: ["foods"] });
    },
  });
  const deleteFood = useMutation({
    mutationFn: (foodId: string) => api(`/api/foods/${foodId}`, { method: "DELETE" }),
    onSuccess: () => {
      setSelected(null);
      queryClient.invalidateQueries({ queryKey: ["foods"] });
    },
  });
  const updateLog = useMutation({
    mutationFn: () => api(`/api/nutrition/logs/${editingLog.logId}`, {
      method: "PATCH",
      body: JSON.stringify({
        logDate: editingLog.logDate.slice(0, 10),
        mealSlot: editingLog.mealSlot,
        foodId: editingLog.foodId,
        quantityG: Number(editingLog.quantityG),
        caloriesLogged: Number(editingLog.caloriesLogged),
        proteinLogged: Number(editingLog.proteinLogged),
        carbsLogged: Number(editingLog.carbsLogged),
        fatLogged: Number(editingLog.fatLogged),
        mealTime: editingLog.mealTime || undefined,
        notes: editingLog.notes || undefined,
      }),
    }),
    onSuccess: () => {
      setEditingLog(null);
      refreshNutrition(queryClient);
    },
  });
  const deleteLog = useMutation({
    mutationFn: (logId: string) => api(`/api/nutrition/logs/${logId}`, { method: "DELETE" }),
    onSuccess: () => refreshNutrition(queryClient),
  });
  const completePlan = useMutation({
    mutationFn: () => api("/api/nutrition/assigned-plan/complete", { method: "POST", body: JSON.stringify({ date }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["assigned-plan"] }),
  });

  const totals = summary.data?.totals ?? {};
  const plan = assigned.data?.plan;
  const roles = me.data?.user?.roles ?? [];
  const isManagement = roles.includes("admin") || roles.includes("coach");
  const canManagePublic = me.data?.permissions?.includes("admin:manage_food_db") || me.data?.permissions?.includes("mod:approve_food");

  if (isManagement) {
    return (
      <AppShell>
        <Badge>Manager account</Badge>
        <h1 className="mt-3 text-4xl font-black">Nutrition</h1>
        <p className="mt-3 text-sm text-zinc-300">Coach/admin accounts cannot log personal nutrition in Option B. Use a separate athlete account for self-tracking.</p>
        <Link href={roleHomePath(me.data?.user)}><Button className="mt-4">Go to manager workspace</Button></Link>
      </AppShell>
    );
  }

  function openFoodForm(food?: any) {
    setFoodEditId(food?.foodId ?? null);
    setFoodForm(food ? {
      name: food.name,
      brand: food.brand ?? "",
      servingSizeG: food.servingSizeG,
      calories: food.calories,
      proteinG: food.proteinG,
      carbohydratesG: food.carbohydratesG,
      fatG: food.fatG,
      fiberG: food.fiberG ?? "",
      sugarG: food.sugarG ?? "",
      sodiumMg: food.sodiumMg ?? "",
      notes: food.notes ?? "",
    } : blankFood);
    setFoodModal(true);
  }

  function setQuantityAndRecalculate(value: number) {
    setQuantityG(value);
    setLogMacros(calculate(selected, value));
  }

  function openEditLog(log: any) {
    setEditingLog({
      ...log,
      logDate: log.logDate.slice(0, 10),
      caloriesLogged: Number(log.caloriesLogged ?? 0),
      proteinLogged: Number(log.proteinLogged ?? 0),
      carbsLogged: Number(log.carbsLogged ?? 0),
      fatLogged: Number(log.fatLogged ?? 0),
    });
  }

  function updateEditingQuantity(value: number) {
    if (!editingLog) return;
    const food = (foods.data?.foods ?? []).find((item: any) => item.foodId === editingLog.foodId) ?? editingLog.food;
    setEditingLog({ ...editingLog, quantityG: value, ...calculate(food, value) });
  }

  function updateEditingFood(foodId: string) {
    if (!editingLog) return;
    const food = (foods.data?.foods ?? []).find((item: any) => item.foodId === foodId) ?? editingLog.food;
    setEditingLog({ ...editingLog, foodId, food, ...calculate(food, Number(editingLog.quantityG)) });
  }

  return (
    <AppShell>
      <Badge>Macro ledger</Badge>
      <h1 className="mt-3 text-4xl font-black">Nutrition</h1>
      <p className="mt-2 text-sm text-zinc-400">Search verified foods, add personal custom foods, and log meals with computed calories and macros.</p>

      {plan ? <AssignedPlan plan={plan} assigned={assigned.data} completePlan={completePlan} /> : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle>Food search</CardTitle>
                <Button variant="secondary" onClick={() => openFoodForm()}><Plus className="h-4 w-4" /> Add Custom Food</Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="block text-sm font-medium text-zinc-200">
                Search food database <span className="text-xs text-zinc-500">Optional</span>
                <span className="mt-2 flex gap-2">
                  <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search food database or add custom food..." />
                  <Button size="icon" aria-label="Search foods"><Search className="h-4 w-4" /></Button>
                </span>
              </label>
              <div className="grid gap-2">
                {(foods.data?.foods ?? []).map((food: any) => {
                  const canEdit = food.createdBy === me.data?.user?.userId || canManagePublic;
                  return (
                    <div key={food.foodId} className="rounded-md border border-white/10 bg-white/5 p-3">
                      <button onClick={() => { setSelected(food); setLogMacros(calculate(food, quantityG)); }} className="w-full text-left">
                        <div className="flex justify-between gap-3"><span className="font-semibold">{food.name}</span><span className="text-sm text-zinc-400">{food.calories} kcal</span></div>
                        <p className="text-sm text-zinc-500">{food.brand || "Custom"} - P {food.proteinG}g C {food.carbohydratesG}g F {food.fatG}g per {food.servingSizeG}g</p>
                        <p className="mt-1 text-xs text-zinc-500">{food.isPublic ? "Seeded/public food" : "Personal custom food"} {food.isVerified ? "- Verified" : ""}</p>
                      </button>
                      {canEdit ? (
                        <div className="mt-3 flex gap-2">
                          <Button variant="secondary" size="sm" onClick={() => openFoodForm(food)}><Pencil className="h-4 w-4" /> Edit</Button>
                          {!food.isPublic || roles.includes("admin") ? <Button variant="danger" size="sm" onClick={() => confirm(`Delete ${food.name}?`) && deleteFood.mutate(food.foodId)}><Trash2 className="h-4 w-4" /> Delete</Button> : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
                {foods.isLoading ? <p className="rounded-md border border-white/10 bg-black/20 p-4 text-sm text-zinc-400">Loading foods...</p> : null}
                {!foods.isLoading && !foods.data?.foods?.length ? <p className="rounded-md border border-white/10 bg-black/20 p-4 text-sm text-zinc-400">No foods found. Add a custom food to log it immediately.</p> : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Log meal</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-md border border-white/10 bg-black/25 p-4">
                <p className="text-sm text-zinc-400">Food item <span className="text-lime-200">Required</span></p>
                <p className="mt-1 text-lg font-bold">{selected?.name ?? "Select a food item from search"}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Meal date" required><Input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></Field>
                <Field label="Meal type / slot" required><Select value={mealSlot} onChange={setMealSlot} options={mealSlots} /></Field>
                <Field label="Quantity eaten in grams" required><Input value={quantityG} onChange={(event) => setQuantityAndRecalculate(Number(event.target.value))} type="number" min={1} placeholder="150" /></Field>
                <Field label="Meal time" helper="Optional"><Input type="time" value={mealTime} onChange={(event) => setMealTime(event.target.value)} /></Field>
              </div>
              <p className="text-xs leading-5 text-zinc-500">Macros are calculated from quantity but can be adjusted before saving.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Calculated calories (kcal)" required><Input type="number" min={0} value={logMacros.caloriesLogged} onChange={(event) => setLogMacros({ ...logMacros, caloriesLogged: Number(event.target.value) })} /></Field>
                <Field label="Protein (g)" required><Input type="number" min={0} value={logMacros.proteinLogged} onChange={(event) => setLogMacros({ ...logMacros, proteinLogged: Number(event.target.value) })} /></Field>
                <Field label="Carbohydrates (g)" required><Input type="number" min={0} value={logMacros.carbsLogged} onChange={(event) => setLogMacros({ ...logMacros, carbsLogged: Number(event.target.value) })} /></Field>
                <Field label="Fat (g)" required><Input type="number" min={0} value={logMacros.fatLogged} onChange={(event) => setLogMacros({ ...logMacros, fatLogged: Number(event.target.value) })} /></Field>
              </div>
              <Field label="Notes" helper="Optional"><Input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Sauce, prep notes, appetite, or context" /></Field>
              {logMeal.error ? <p className="text-sm text-red-200">{(logMeal.error as Error).message}</p> : null}
              {logMeal.isSuccess ? <p className="text-sm text-lime-200">Meal saved. Daily totals are updated.</p> : null}
              <Button disabled={!selected || quantityG <= 0 || logMeal.isPending} className="w-full" onClick={() => logMeal.mutate()}>
                <Soup className="h-4 w-4" /> {logMeal.isPending ? "Logging..." : "Log food"}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Today&apos;s summary</CardTitle></CardHeader>
            <CardContent>
              <MacroChart protein={totals.protein ?? 0} carbs={totals.carbs ?? 0} fat={totals.fat ?? 0} />
              <p className="text-center text-2xl font-black">{formatNumber(totals.calories)} kcal</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Today&apos;s logs</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <THead><TR><TH>Meal</TH><TH>Food</TH><TH>Qty (g)</TH><TH>kcal</TH><TH>Protein (g)</TH><TH>Actions</TH></TR></THead>
                <TBody>
                  {(summary.data?.logs ?? []).map((log: any) => (
                    <TR key={log.logId}>
                      <TD>{log.mealSlot}<span className="block text-xs text-zinc-500">{log.mealTime || "time optional"}</span></TD>
                      <TD>{log.food.name}</TD><TD>{formatNumber(log.quantityG, 1)}</TD><TD>{formatNumber(log.caloriesLogged)}</TD><TD>{formatNumber(log.proteinLogged, 1)}</TD>
                      <TD className="space-x-2"><Button size="sm" variant="secondary" onClick={() => openEditLog(log)}><Pencil className="h-4 w-4" /> Edit</Button><Button size="sm" variant="danger" onClick={() => confirm("Delete this meal log?") && deleteLog.mutate(log.logId)}><Trash2 className="h-4 w-4" /> Delete</Button></TD>
                    </TR>
                  ))}
                  {summary.isLoading ? <TR><TD colSpan={6}>Loading logs...</TD></TR> : null}
                  {!summary.isLoading && !(summary.data?.logs ?? []).length ? <TR><TD colSpan={6}>No meals logged for this date.</TD></TR> : null}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={foodModal} onOpenChange={setFoodModal} title={foodEditId ? "Edit custom food" : "Add custom food"}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Food name" required><Input value={foodForm.name} onChange={(event) => setFoodForm({ ...foodForm, name: event.target.value })} placeholder="Turkey chili" /></Field>
          <Field label="Brand" helper="Optional"><Input value={foodForm.brand} onChange={(event) => setFoodForm({ ...foodForm, brand: event.target.value })} /></Field>
          <Field label="Serving size in grams" required><Input type="number" value={foodForm.servingSizeG} onChange={(event) => setFoodForm({ ...foodForm, servingSizeG: Number(event.target.value) })} /></Field>
          <Field label="Calories per serving (kcal)" required><Input type="number" value={foodForm.calories} onChange={(event) => setFoodForm({ ...foodForm, calories: Number(event.target.value) })} /></Field>
          <Field label="Protein grams per serving" required><Input type="number" value={foodForm.proteinG} onChange={(event) => setFoodForm({ ...foodForm, proteinG: Number(event.target.value) })} /></Field>
          <Field label="Carbohydrates grams per serving" required><Input type="number" value={foodForm.carbohydratesG} onChange={(event) => setFoodForm({ ...foodForm, carbohydratesG: Number(event.target.value) })} /></Field>
          <Field label="Fat grams per serving" required><Input type="number" value={foodForm.fatG} onChange={(event) => setFoodForm({ ...foodForm, fatG: Number(event.target.value) })} /></Field>
          <Field label="Fiber grams" helper="Optional"><Input type="number" value={foodForm.fiberG} onChange={(event) => setFoodForm({ ...foodForm, fiberG: event.target.value })} /></Field>
          <Field label="Sugar grams" helper="Optional"><Input type="number" value={foodForm.sugarG} onChange={(event) => setFoodForm({ ...foodForm, sugarG: event.target.value })} /></Field>
          <Field label="Sodium mg" helper="Optional"><Input type="number" value={foodForm.sodiumMg} onChange={(event) => setFoodForm({ ...foodForm, sodiumMg: event.target.value })} /></Field>
          <Field label="Notes" helper="Optional"><Input value={foodForm.notes} onChange={(event) => setFoodForm({ ...foodForm, notes: event.target.value })} /></Field>
          {saveFood.error ? <p className="text-sm text-red-200 sm:col-span-2">{(saveFood.error as Error).message}</p> : null}
          <Button className="sm:col-span-2" disabled={!foodForm.name || saveFood.isPending} onClick={() => saveFood.mutate()}><CheckCircle2 className="h-4 w-4" /> Save food</Button>
        </div>
      </Dialog>

      <Dialog open={Boolean(editingLog)} onOpenChange={(open) => !open && setEditingLog(null)} title="Edit logged meal">
        {editingLog ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Meal date" required><Input type="date" value={editingLog.logDate.slice(0, 10)} onChange={(event) => setEditingLog({ ...editingLog, logDate: event.target.value })} /></Field>
              <Field label="Meal type / slot" required><Select value={editingLog.mealSlot} onChange={(value) => setEditingLog({ ...editingLog, mealSlot: value })} options={mealSlots} /></Field>
              <Field label="Food item" required>
                <select className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white" value={editingLog.foodId} onChange={(event) => updateEditingFood(event.target.value)}>
                  {[
                    editingLog.food,
                    ...(foods.data?.foods ?? []).filter((food: any) => food.foodId !== editingLog.foodId),
                  ].filter(Boolean).map((food: any) => <option key={food.foodId} value={food.foodId}>{food.name}</option>)}
                </select>
              </Field>
              <Field label="Quantity eaten in grams" required><Input type="number" min={1} value={editingLog.quantityG} onChange={(event) => updateEditingQuantity(Number(event.target.value))} /></Field>
              <Field label="Meal time" helper="Optional"><Input type="time" value={editingLog.mealTime ?? ""} onChange={(event) => setEditingLog({ ...editingLog, mealTime: event.target.value })} /></Field>
            </div>
            <p className="text-xs leading-5 text-zinc-500">Macros are calculated from quantity but can be adjusted before saving.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Calculated calories (kcal)" required><Input type="number" min={0} value={editingLog.caloriesLogged} onChange={(event) => setEditingLog({ ...editingLog, caloriesLogged: Number(event.target.value) })} /></Field>
              <Field label="Protein (g)" required><Input type="number" min={0} value={editingLog.proteinLogged} onChange={(event) => setEditingLog({ ...editingLog, proteinLogged: Number(event.target.value) })} /></Field>
              <Field label="Carbohydrates (g)" required><Input type="number" min={0} value={editingLog.carbsLogged} onChange={(event) => setEditingLog({ ...editingLog, carbsLogged: Number(event.target.value) })} /></Field>
              <Field label="Fat (g)" required><Input type="number" min={0} value={editingLog.fatLogged} onChange={(event) => setEditingLog({ ...editingLog, fatLogged: Number(event.target.value) })} /></Field>
            </div>
            <Field label="Notes" helper="Optional"><Input value={editingLog.notes ?? ""} onChange={(event) => setEditingLog({ ...editingLog, notes: event.target.value })} /></Field>
            {updateLog.error ? <p className="text-sm text-red-200">{(updateLog.error as Error).message}</p> : null}
            {updateLog.isSuccess ? <p className="text-sm text-lime-200">Meal updated. Daily totals are refreshed.</p> : null}
            <Button disabled={updateLog.isPending || Number(editingLog.quantityG) <= 0} onClick={() => updateLog.mutate()}><CheckCircle2 className="h-4 w-4" /> Save log</Button>
          </div>
        ) : null}
      </Dialog>
    </AppShell>
  );
}

function AssignedPlan({ plan, assigned, completePlan }: { plan: any; assigned: any; completePlan: any }) {
  const totals = assigned?.totals ?? {};
  const threshold = plan.completionThresholdPct;
  const calorieRequired = plan.caloriesTarget * (threshold / 100);
  const proteinRequired = plan.proteinGTarget * (threshold / 100);
  return (
    <Card className="mt-6">
      <CardHeader><CardTitle>Coach assigned plan <Badge className="ml-2">Coach Plan</Badge></CardTitle></CardHeader>
      <CardContent className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <h2 className="text-2xl font-black">{plan.title}</h2>
          <p className="mt-2 text-sm text-zinc-400">{new Date(plan.startDate).toLocaleDateString()} to {new Date(plan.endDate).toLocaleDateString()} - threshold {threshold}%</p>
          <p className="mt-3 text-sm text-zinc-300">{plan.notes || "No coach notes."}</p>
          <div className="mt-4 grid gap-2 text-sm">
            <p>Calories target: {formatNumber(plan.caloriesTarget)} kcal</p>
            <p>Protein target: {formatNumber(plan.proteinGTarget)} g</p>
            <p>Completion requirement: {formatNumber(calorieRequired)} kcal and {formatNumber(proteinRequired)} g protein</p>
          </div>
        </div>
        <div className="space-y-3">
          <Progress value={(totals.calories / calorieRequired) * 100} />
          <p className="text-sm text-zinc-300">{formatNumber(totals.calories)} calories logged, {formatNumber(Math.max(0, calorieRequired - totals.calories))} remaining for completion.</p>
          <p className="text-sm text-zinc-300">{formatNumber(totals.protein, 1)}g protein logged, {formatNumber(Math.max(0, proteinRequired - totals.protein), 1)}g remaining.</p>
          {completePlan.error ? <p className="rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{(completePlan.error as Error).message}</p> : null}
          {assigned?.completion?.markedComplete ? <Badge>Completed today</Badge> : <Button disabled={!assigned?.canComplete || completePlan.isPending} onClick={() => completePlan.mutate()}><CheckCircle2 className="h-4 w-4" /> Mark day complete</Button>}
        </div>
      </CardContent>
    </Card>
  );
}

function calculate(food: any, quantityG: number) {
  if (!food || !quantityG) return { caloriesLogged: 0, proteinLogged: 0, carbsLogged: 0, fatLogged: 0 };
  const factor = quantityG / food.servingSizeG;
  return {
    caloriesLogged: Number((food.calories * factor).toFixed(1)),
    proteinLogged: Number((food.proteinG * factor).toFixed(1)),
    carbsLogged: Number((food.carbohydratesG * factor).toFixed(1)),
    fatLogged: Number((food.fatG * factor).toFixed(1)),
  };
}

function refreshNutrition(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["nutrition"] });
  queryClient.invalidateQueries({ queryKey: ["assigned-plan"] });
  queryClient.invalidateQueries({ queryKey: ["dashboard"] });
}

function Field({ label, helper, required, children }: { label: string; helper?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-zinc-200">
      {label} <span className={required ? "text-xs text-lime-200" : "text-xs text-zinc-500"}>{required ? "Required" : helper ?? "Optional"}</span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

function Select({ value, options, onChange }: { value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <select className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white" value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  );
}
