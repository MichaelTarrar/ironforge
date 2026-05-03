import { ok } from "@/lib/api";
import { clearAuthCookie } from "@/lib/auth";

export async function POST() {
  await clearAuthCookie();
  return ok({ ok: true });
}
