import { ok } from "@/lib/api";
import { startSession } from "@/lib/auth";
import { route } from "@/lib/route";

/** Also renews the cookie, so role and plan changes reach the page guard. */
export const GET = route(null, async ({ me }) => ok(await startSession(me.userId)));
