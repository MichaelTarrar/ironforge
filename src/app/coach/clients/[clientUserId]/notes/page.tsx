"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Eye, Pencil } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/client-api";

export default function ClientNotesPage() {
  const params = useParams<{ clientUserId: string }>();
  const notes = useQuery({ queryKey: ["coach-client-notes", params.clientUserId], queryFn: () => api<any>(`/api/coach/notes?clientUserId=${params.clientUserId}`) });
  return (
    <AppShell>
      <Link href={`/coach/clients/${params.clientUserId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Back to Client</Link>
      <Badge className="mt-5">Client notes</Badge>
      <h1 className="text-4xl tracking-wide sm:text-5xl">Notes</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle>Notes for this client</CardTitle></CardHeader>
        <CardContent className="grid gap-3">
          {(notes.data?.notes ?? []).map((note: any) => (
            <div key={note.noteId} className="rounded-md border border-line bg-muted p-4">
              <p className="text-sm text-soft">{note.content}</p>
              <p className="mt-2 text-xs text-soft">{note.isPrivate ? "Private" : "Shared"} - {new Date(note.createdAt).toLocaleString()}</p>
              <div className="mt-3 flex gap-2"><Link href={`/coach/notes/${note.noteId}`}><Button size="sm" variant="secondary"><Eye className="h-4 w-4" /> View</Button></Link><Link href={`/coach/notes/${note.noteId}/edit`}><Button size="sm" variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link></div>
            </div>
          ))}
          {notes.isLoading ? <p className="text-sm text-soft">Loading notes...</p> : null}
          {!notes.isLoading && !(notes.data?.notes ?? []).length ? <p className="text-sm text-soft">No notes for this client yet.</p> : null}
        </CardContent>
      </Card>
    </AppShell>
  );
}
