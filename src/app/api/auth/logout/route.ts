import { ok } from "@/lib/api";
import { endSession } from "@/lib/auth";
import { publicRoute } from "@/lib/route";

export const POST = publicRoute(async () => {
  await endSession();
  return ok({ ok: true });
});
