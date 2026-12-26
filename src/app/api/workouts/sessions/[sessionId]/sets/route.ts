import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { setSchema } from "@/lib/validators";

export const POST = route<{ sessionId: string }>("workout:log_session", async ({ request, me, params: { sessionId } }) => {
  const session = await prisma.workoutSession.findFirst({ where: { sessionId, userId: me.userId } });
  if (!session) return problem("Session not found", 404);
  const input = await parseJson(request, setSchema);
  const set = await prisma.sessionSet.create({
    data: {
      sessionId,
      exerciseId: input.exerciseId,
      setNumber: input.setNumber,
      repsCompleted: input.repsCompleted,
      weightKg: input.weightKg,
      bodyweightKg: input.bodyweightKg,
      rirActual: input.rirActual,
      rpeActual: input.rpeActual,
      durationSeconds: input.durationSeconds,
      restTakenSeconds: input.restTakenSeconds,
      isWarmup: input.isWarmup ?? false,
      notes: input.notes,
    },
    include: { exercise: true },
  });
  return ok({ set }, 201);
});
