import { NextResponse, type NextRequest } from "next/server";
import { fail } from "./api";
import { getSessionUser, type SessionUser } from "./auth";

type Context<P> = { request: NextRequest; me: SessionUser; params: P };
type Handler<P> = (context: Context<P>) => Promise<Response>;

/** For handlers anyone may call. Errors become JSON responses. */
export function publicRoute(handler: (request: NextRequest) => Promise<Response>) {
  return (request: NextRequest) => handler(request).catch(fail);
}

/** For handlers that need a signed-in user, and optionally one permission. */
export function route<P = Record<string, never>>(permission: string | null, handler: Handler<P>) {
  return async (request: NextRequest, { params }: { params: Promise<P> }) => {
    try {
      const me = await getSessionUser(request);
      if (!me) return problem("Authentication required", 401);
      if (permission && !me.permissions.includes(permission)) return problem(`Missing permission: ${permission}`, 403);
      return await handler({ request, me, params: await params });
    } catch (error) {
      return fail(error);
    }
  };
}

export function problem(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}
