"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Soup } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { MacroChart } from "@/components/charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";
import { formatNumber, todayIso } from "@/lib/utils";

export default function NutritionPage() {
  const queryClient = useQueryClient();
  const [query, setQuery] = React.useState("chicken");
  const [selected, setSelected] = React.useState<any>(null);
  const [quantityG, setQuantityG] = React.useState(150);
  const [mealSlot, setMealSlot] = React.useState("lunch");
  const date = todayIso();
  const foods = useQuery({ queryKey: ["foods", query], queryFn: () => api<any>(`/api/foods?query=${encodeURIComponent(query)}`) });
  const summary = useQuery({ queryKey: ["nutrition", date], queryFn: () => api<any>(`/api/nutrition/summary?date=${date}`) });
  const logMeal = useMutation({
    mutationFn: () => api("/api/nutrition/logs", { method: "POST", body: JSON.stringify({ logDate: date, mealSlot, foodId: selected.foodId, quantityG }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["nutrition"] }),
  });
  const totals = summary.data?.totals ?? {};

  return (
    <AppShell>
      <Badge>Macro ledger</Badge>
      <h1 className="mt-3 text-4xl font-black">Nutrition</h1>
      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_0.8fr]">
        <Card>
          <CardHeader><CardTitle>Food search</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search foods" />
              <Button size="icon" aria-label="Search foods"><Search className="h-4 w-4" /></Button>
            </div>
            <div className="grid gap-2">
              {(foods.data?.foods ?? []).map((food: any) => (
                <button key={food.foodId} onClick={() => setSelected(food)} className="rounded-md border border-white/10 bg-white/5 p-3 text-left hover:border-lime-300/40">
                  <div className="flex justify-between gap-3"><span className="font-semibold">{food.name}</span><span className="text-sm text-zinc-400">{food.calories} kcal</span></div>
                  <p className="text-sm text-zinc-500">{food.brand} · P {food.proteinG} C {food.carbohydratesG} F {food.fatG} per {food.servingSizeG}g</p>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Log meal</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-md border border-white/10 bg-black/25 p-4">
              <p className="text-sm text-zinc-400">Selected food</p>
              <p className="mt-1 text-lg font-bold">{selected?.name ?? "Pick a food item"}</p>
            </div>
            <Input value={mealSlot} onChange={(event) => setMealSlot(event.target.value)} placeholder="Meal slot" />
            <Input value={quantityG} onChange={(event) => setQuantityG(Number(event.target.value))} type="number" min={1} placeholder="Quantity grams" />
            <Button disabled={!selected || logMeal.isPending} className="w-full" onClick={() => logMeal.mutate()}>
              <Soup className="h-4 w-4" /> {logMeal.isPending ? "Logging..." : "Log food"}
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[0.7fr_1.3fr]">
        <Card>
          <CardHeader><CardTitle>Daily totals</CardTitle></CardHeader>
          <CardContent>
            <MacroChart protein={totals.protein ?? 0} carbs={totals.carbs ?? 0} fat={totals.fat ?? 0} />
            <p className="text-center text-2xl font-black">{formatNumber(totals.calories)} kcal</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Meal table</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <THead><TR><TH>Meal</TH><TH>Food</TH><TH>Qty</TH><TH>Calories</TH><TH>Protein</TH></TR></THead>
              <TBody>
                {(summary.data?.logs ?? []).map((log: any) => (
                  <TR key={log.logId}><TD>{log.mealSlot}</TD><TD>{log.food.name}</TD><TD>{log.quantityG}g</TD><TD>{formatNumber(log.caloriesLogged)}</TD><TD>{formatNumber(log.proteinLogged)}g</TD></TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
