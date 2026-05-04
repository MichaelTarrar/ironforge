import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { workoutSessionUpdateSchema } from "@/lib/validators";

function sessionStartedAt(workoutDate: Date | string | null | undefined, startTime: string | null | undefined, fallback: Date) {
  if (!workoutDate && !startTime) return undefined;
  const startedAt = workoutDate ? new Date(workoutDate) : new Date(fallback);
  if (startTime) {
    const [hours, minutes] = startTime.split(":").map(Number);
    if (Number.isFinite(hours)) startedAt.setHours(hours, Number.isFinite(minutes) ? minutes : 0, 0, 0);
  }
  return startedAt;
}

export async function GET(request: NextRequest, context: { params: Promise<{ sessionId: string }> }) {
  const auth = await guard(request, "workout:log_session");
  if ("error" in auth) return auth.error;
  const { sessionId } = await context.params;
  const session = await prisma.workoutSession.findFirst({
    where: { sessionId, userId: auth.user.userId },
    include: {
      sets: { include: { exercise: true }, orderBy: [{ loggedAt: "asc" }, { setNumber: "asc" }] },
      template: true,
      dayTemplate: true,
      adjustments: { include: { exercise: true }, orderBy: { appliedAt: "desc" } },
    },
  });
  if (!session) return NextResponse.json({ error: "Workout session not found" }, { status: 404 });
  const records = await prisma.personalRecord.findMany({
    where: { userId: auth.user.userId, setId: { in: session.sets.map((set) => set.setId) } },
    include: { exercise: true },
    orderBy: { achievedAt: "desc" },
  });
  return ok({ session, records });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ sessionId: string }> }) {
  try {
    const auth = await guard(request, "workout:log_session");
    if ("error" in auth) return auth.error;
    const { sessionId } = await context.params;
    const existing = await prisma.workoutSession.findFirst({ where: { sessionId, userId: auth.user.userId } });
    if (!existing) return NextResponse.json({ error: "Workout session not found" }, { status: 404 });
    const input = workoutSessionUpdateSchema.parse(await request.json().catch(() => ({})));
    const workoutDate = input.workoutDate ? new Date(input.workoutDate) : existing.workoutDate;
    const startTime = input.startTime ?? existing.startTime;
    const session = await prisma.workoutSession.update({
      where: { sessionId },
      data: {
        title: input.title,
        workoutType: input.workoutType,
        workoutDate: input.workoutDate ? new Date(input.workoutDate) : undefined,
        startTime: input.startTime,
        notes: input.notes,
        status: input.status,
        completedAt: input.status === "completed" ? new Date() : input.status === "in_progress" ? null : undefined,
        rpeOverall: input.rpeOverall,
        durationSeconds: input.durationSeconds,
        startedAt: sessionStartedAt(workoutDate, startTime, existing.startedAt),
        cardioActivity: input.cardioActivity,
        cardioDurationMinutes: input.cardioDurationMinutes,
        cardioDistanceKm: input.cardioDistanceKm,
        cardioAverageHeartRate: input.cardioAverageHeartRate,
        cardioCaloriesBurned: input.cardioCaloriesBurned,
        cardioIntensity: input.cardioIntensity,
      },
      include: { sets: { include: { exercise: true } } },
    });
    return ok({ session });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ sessionId: string }> }) {
  try {
    const auth = await guard(request, "workout:log_session");
    if ("error" in auth) return auth.error;
    const { sessionId } = await context.params;
    const existing = await prisma.workoutSession.findFirst({ where: { sessionId, userId: auth.user.userId } });
    if (!existing) return NextResponse.json({ error: "Workout session not found" }, { status: 404 });
    await prisma.workoutSession.delete({ where: { sessionId } });
    return ok({ deleted: true, sessionId });
  } catch (error) {
    return fail(error);
  }
}
