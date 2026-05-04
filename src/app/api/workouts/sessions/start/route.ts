import type { NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { startSessionSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "workout:log_session");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, startSessionSchema);
    const workoutDate = input.workoutDate ? new Date(input.workoutDate) : undefined;
    const session = await prisma.workoutSession.create({
      data: { ...input, workoutDate, userId: auth.user.userId, status: "in_progress" },
    });
    return ok({ session }, 201);
  } catch (error) {
    return fail(error);
  }
}
