import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { coachNoteSchema } from "@/lib/validators";

const includeNote = {
  client: { select: { userId: true, displayName: true, username: true, email: true } },
};

async function findNote(coachUserId: string, noteId: string) {
  return prisma.coachNote.findFirst({ where: { coachUserId, noteId }, include: includeNote });
}

export const GET = route<{ noteId: string }>("coach:manage_clients", async ({ me, params: { noteId } }) => {
  const note = await findNote(me.userId, noteId);
  if (!note) return problem("Note not found", 404);
  return ok({ note });
});

export const PATCH = route<{ noteId: string }>("coach:manage_clients", async ({ request, me, params: { noteId } }) => {
  const existing = await findNote(me.userId, noteId);
  if (!existing) return problem("Note not found", 404);
  const input = await parseJson(request, coachNoteSchema.partial());
  const note = await prisma.coachNote.update({
    where: { noteId },
    data: { content: input.content, isPrivate: input.isPrivate },
    include: includeNote,
  });
  return ok({ note });
});

export const DELETE = route<{ noteId: string }>("coach:manage_clients", async ({ me, params: { noteId } }) => {
  const existing = await findNote(me.userId, noteId);
  if (!existing) return problem("Note not found", 404);
  await prisma.coachNote.delete({ where: { noteId } });
  return ok({ deleted: true, noteId });
});
