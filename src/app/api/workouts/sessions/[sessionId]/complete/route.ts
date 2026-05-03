import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { completeWorkoutAndRecommend } from "@/lib/adaptive-engine";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { completeSessionSchema } from "@/lib/validators";

export async function POST(request: NextRequest, context: { params: Promise<{ sessionId: string }> }) {
  try {
    const auth = await guard(request, "workout:log_session");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, completeSessionSchema);
    const { sessionId } = await context.params;
    const result = await completeWorkoutAndRecommend(sessionId, auth.user.userId, input.rpeOverall, input.notes);
    if (!result) return NextResponse.json({ error: "Session not found" }, { status: 404 });
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}
