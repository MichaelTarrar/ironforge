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
      <Link href="/coach/notes" className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Back to Notes</Link>
      <Badge className="mt-5">Coach note</Badge>
      <h1 className="text-4xl tracking-wide sm:text-5xl">{item?.client?.displayName ?? "Client note"}</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle>{item?.isPrivate ? "Private" : "Shared"} note</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm text-soft">
          <p>{item?.content}</p>
          <p className="text-soft">Created {item?.createdAt ? new Date(item.createdAt).toLocaleString() : ""}</p>
          <Link href={`/coach/notes/${params.noteId}/edit`}><Button variant="secondary"><Pencil className="h-4 w-4" /> Edit note</Button></Link>
        </CardContent>
      </Card>
    </AppShell>
  );
}
