"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/client-api";

export default function CoachNoteDetailPage() {
  const params = useParams<{ noteId: string }>();
  const note = useQuery({ queryKey: ["coach-note", params.noteId], queryFn: () => api<any>(`/api/coach/notes/${params.noteId}`) });
  const item = note.data?.note;
  return (
    <AppShell>
      <Link href="/coach/notes" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Notes</Link>
      <Badge className="mt-5">Coach note</Badge>
      <h1 className="mt-3 text-4xl font-black">{item?.client?.displayName ?? "Client note"}</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle>{item?.isPrivate ? "Private" : "Shared"} note</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm text-zinc-300">
          <p>{item?.content}</p>
          <p className="text-zinc-500">Created {item?.createdAt ? new Date(item.createdAt).toLocaleString() : ""}</p>
          <Link href={`/coach/notes/${params.noteId}/edit`}><Button variant="secondary"><Pencil className="h-4 w-4" /> Edit note</Button></Link>
        </CardContent>
      </Card>
    </AppShell>
  );
}
