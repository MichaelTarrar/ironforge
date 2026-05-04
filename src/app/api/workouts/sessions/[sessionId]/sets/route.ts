import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { setSchema } from "@/lib/validators";

export async function POST(request: NextRequest, context: { params: Promise<{ sessionId: string }> }) {
  try {
    const auth = await guard(request, "workout:log_session");
    if ("error" in auth) return auth.error;
    const { sessionId } = await context.params;
    const session = await prisma.workoutSession.findFirst({ where: { sessionId, userId: auth.user.userId } });
    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });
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
  } catch (error) {
    return fail(error);
  }
}
