import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { coachNoteSchema } from "@/lib/validators";

const includeNote = {
  client: { select: { userId: true, displayName: true, username: true, email: true } },
};

async function findNote(coachUserId: string, noteId: string) {
  return prisma.coachNote.findFirst({ where: { coachUserId, noteId }, include: includeNote });
}

export async function GET(request: NextRequest, context: { params: Promise<{ noteId: string }> }) {
  const auth = await guard(request, "coach:manage_clients");
  if ("error" in auth) return auth.error;
  const { noteId } = await context.params;
  const note = await findNote(auth.user.userId, noteId);
  if (!note) return NextResponse.json({ error: "Note not found" }, { status: 404 });
  return ok({ note });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ noteId: string }> }) {
  try {
    const auth = await guard(request, "coach:manage_clients");
    if ("error" in auth) return auth.error;
    const { noteId } = await context.params;
    const existing = await findNote(auth.user.userId, noteId);
    if (!existing) return NextResponse.json({ error: "Note not found" }, { status: 404 });
    const input = coachNoteSchema.partial().parse(await request.json().catch(() => ({})));
    const note = await prisma.coachNote.update({
      where: { noteId },
      data: { content: input.content, isPrivate: input.isPrivate },
      include: includeNote,
    });
    return ok({ note });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ noteId: string }> }) {
  try {
    const auth = await guard(request, "coach:manage_clients");
    if ("error" in auth) return auth.error;
    const { noteId } = await context.params;
    const existing = await findNote(auth.user.userId, noteId);
    if (!existing) return NextResponse.json({ error: "Note not found" }, { status: 404 });
    await prisma.coachNote.delete({ where: { noteId } });
    return ok({ deleted: true, noteId });
  } catch (error) {
    return fail(error);
  }
}
