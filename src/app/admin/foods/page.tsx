"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function AdminFoodsPage() {
  const data = useQuery({ queryKey: ["admin-foods"], queryFn: () => api<any>("/api/admin/foods") });
  return (
    <AppShell>
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      <Badge>Food moderation</Badge>
      <h1 className="mt-3 text-4xl font-black">Foods</h1>
      <p className="mt-2 text-sm text-zinc-400">Review food database records and moderation status.</p>
      <Card className="mt-6">
        <CardHeader><CardTitle>Food approval and moderation</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table><THead><TR><TH>Food</TH><TH>Brand</TH><TH>Serving (g)</TH><TH>Calories</TH><TH>Macros</TH><TH>Status</TH></TR></THead><TBody>{(data.data?.foods ?? []).map((food: any) => <TR key={food.foodId}><TD>{food.name}</TD><TD>{food.brand ?? ""}</TD><TD>{food.servingSizeG}</TD><TD>{food.calories}</TD><TD>P {food.proteinG} C {food.carbohydratesG} F {food.fatG}</TD><TD><Badge>{food.isVerified ? "Verified" : "Pending"}</Badge></TD></TR>)}</TBody></Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
