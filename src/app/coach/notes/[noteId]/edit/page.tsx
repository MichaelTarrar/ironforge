"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Save } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/client-api";

export default function CoachNoteEditPage() {
  const params = useParams<{ noteId: string }>();
  const router = useRouter();
  const note = useQuery({ queryKey: ["coach-note", params.noteId], queryFn: () => api<any>(`/api/coach/notes/${params.noteId}`) });
  const [content, setContent] = React.useState("");
  const [isPrivate, setPrivate] = React.useState(true);
  React.useEffect(() => {
    if (note.data?.note && !content) {
      setContent(note.data.note.content);
      setPrivate(note.data.note.isPrivate);
    }
  }, [note.data?.note, content]);
  const save = useMutation({
    mutationFn: () => api(`/api/coach/notes/${params.noteId}`, { method: "PATCH", body: JSON.stringify({ content, isPrivate }) }),
    onSuccess: () => router.push(`/coach/notes/${params.noteId}`),
  });
  return (
    <AppShell>
      <Link href={`/coach/notes/${params.noteId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> Back to Note</Link>
      <Badge className="mt-5">Edit note</Badge>
      <h1 className="text-4xl tracking-wide sm:text-5xl">Edit Coach Note</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle>{note.data?.note?.client?.displayName ?? "Client"}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <textarea className="min-h-40 w-full rounded-md border border-line bg-muted px-3 py-2 text-sm text-foreground outline-none" value={content} onChange={(event) => setContent(event.target.value)} />
          <label className="flex items-center gap-2 text-sm text-soft"><input type="checkbox" checked={isPrivate} onChange={(event) => setPrivate(event.target.checked)} />Private to coach</label>
          {save.error ? <p className="text-sm text-danger">{(save.error as Error).message}</p> : null}
          <Button disabled={!content || save.isPending} onClick={() => save.mutate()}><Save className="h-4 w-4" /> Save note</Button>
        </CardContent>
      </Card>
    </AppShell>
  );
}
