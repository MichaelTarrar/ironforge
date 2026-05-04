"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function AdminExercisesPage() {
  const data = useQuery({ queryKey: ["admin-exercises"], queryFn: () => api<any>("/api/admin/exercises") });
  return (
    <AppShell>
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      <Badge>Exercise moderation</Badge>
      <h1 className="mt-3 text-4xl font-black">Exercises</h1>
      <p className="mt-2 text-sm text-zinc-400">Review exercise library records and premium flags.</p>
      <Card className="mt-6">
        <CardHeader><CardTitle>Exercise approval and premium status</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table><THead><TR><TH>Exercise</TH><TH>Muscle</TH><TH>Equipment</TH><TH>Pattern</TH><TH>Access</TH></TR></THead><TBody>{(data.data?.exercises ?? []).map((exercise: any) => <TR key={exercise.exerciseId}><TD>{exercise.name}</TD><TD>{exercise.primaryMuscle}</TD><TD>{exercise.equipment}</TD><TD>{exercise.movementPattern}</TD><TD><Badge>{exercise.isPremium ? "Premium" : "Free"}</Badge></TD></TR>)}</TBody></Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
