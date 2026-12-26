import { completeWorkoutAndRecommend } from "@/lib/adaptive-engine";
import { ok, parseJson } from "@/lib/api";
import { problem, route } from "@/lib/route";
import { completeSessionSchema } from "@/lib/validators";

export const POST = route<{ sessionId: string }>("workout:log_session", async ({ request, me, params: { sessionId } }) => {
  const input = await parseJson(request, completeSessionSchema);
  const result = await completeWorkoutAndRecommend(sessionId, me.userId, input.rpeOverall, input.notes);
  if (!result) return problem("Session not found", 404);
  return ok(result);
});
