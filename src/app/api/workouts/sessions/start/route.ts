import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";
import { startSessionSchema } from "@/lib/validators";

export const POST = route("workout:log_session", async ({ request, me }) => {
  const input = await parseJson(request, startSessionSchema);
  const workoutDate = input.workoutDate ? new Date(input.workoutDate) : undefined;
  const session = await prisma.workoutSession.create({
    data: { ...input, workoutDate, userId: me.userId, status: "in_progress" },
  });
  return ok({ session }, 201);
});
