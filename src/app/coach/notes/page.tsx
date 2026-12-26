"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Eye, FileText, Pencil } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/client-api";

export default function CoachNotesPage() {
  const notes = useQuery({ queryKey: ["coach-notes"], queryFn: () => api<any>("/api/coach/notes") });
  return (
    <AppShell>
      <Link href="/coach" className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Back to Coach Dashboard</Link>
      <Badge className="mt-5">Coach notes</Badge>
      <h1 className="text-4xl tracking-wide sm:text-5xl">Notes</h1>
      <p className="mt-2 text-sm text-soft">Recent notes across active client relationships.</p>
      <Card className="mt-6">
        <CardHeader><CardTitle>Recent notes</CardTitle></CardHeader>
        <CardContent className="grid gap-3">
          {(notes.data?.notes ?? []).map((note: any) => (
            <div key={note.noteId} className="rounded-md border border-line bg-muted p-4">
              <p className="flex items-center gap-2 font-semibold text-foreground"><FileText className="h-4 w-4 text-primary" />{note.client?.displayName ?? "Client"}</p>
              <p className="mt-2 text-sm text-soft">{note.content}</p>
              <p className="mt-2 text-xs text-soft">{note.isPrivate ? "Private" : "Shared"} - {new Date(note.createdAt).toLocaleString()}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`/coach/notes/${note.noteId}`}><Button size="sm" variant="secondary"><Eye className="h-4 w-4" /> View</Button></Link>
                <Link href={`/coach/notes/${note.noteId}/edit`}><Button size="sm" variant="secondary"><Pencil className="h-4 w-4" /> Edit</Button></Link>
                <Link href={`/coach/clients/${note.client?.userId}/notes`}><Button size="sm" variant="secondary">Client Notes</Button></Link>
              </div>
            </div>
          ))}
          {notes.isLoading ? <p className="text-sm text-soft">Loading notes...</p> : null}
          {!notes.isLoading && !(notes.data?.notes ?? []).length ? <p className="text-sm text-soft">No coach notes yet.</p> : null}
        </CardContent>
      </Card>
    </AppShell>
  );
}
