import { NextResponse, type NextRequest } from "next/server";
import { hasPermission, primaryRole, roleHomePath, routeAccessForPath, type AccessSession } from "@/lib/access-control";
import { authCookieName } from "@/lib/auth-cookie";

const onboardingPath = "/onboarding/athletic-profile";

function base64UrlToBytes(value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function base64UrlToJson<T>(value: string): T {
  const bytes = base64UrlToBytes(value);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

async function verifyJwt(token: string): Promise<AccessSession | null> {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [header, payload, signature] = parts;
  const parsedHeader = base64UrlToJson<{ alg?: string }>(header);
  if (parsedHeader.alg !== "HS256") return null;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const valid = await crypto.subtle.verify("HMAC", key, base64UrlToBytes(signature), new TextEncoder().encode(`${header}.${payload}`));
  if (!valid) return null;

  const session = base64UrlToJson<AccessSession & { exp?: number }>(payload);
  if (session.exp && session.exp * 1000 < Date.now()) return null;
  return session;
}

/** Each kind of account has its own area. Opening another one sends you home. */
const areas = {
  athlete: ["/dashboard", "/nutrition", "/training", "/analytics", "/assigned-diet", "/assigned-exercises"],
  coach: ["/coach"],
  admin: ["/admin", "/schema"],
};

const isUnder = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

function redirect(request: NextRequest, to: string, query: Record<string, string> = {}) {
  const url = new URL(to, request.url);
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value);
  return NextResponse.redirect(url);
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const access = routeAccessForPath(pathname);
  if (!access) return NextResponse.next();

  const token = request.cookies.get(authCookieName)?.value;
  const session = token ? await verifyJwt(token).catch(() => null) : null;
  if (!session) return redirect(request, "/login", { next: pathname });

  const role = primaryRole(session.roles);
  const kind = role === "admin" || role === "coach" ? role : "athlete";
  const inOtherArea = Object.entries(areas).some(([area, paths]) => area !== kind && paths.some((path) => isUnder(pathname, path)));
  if (inOtherArea) return redirect(request, roleHomePath(session), { blocked: pathname });

  if (kind !== "athlete" && isUnder(pathname, "/profile")) return redirect(request, `/${kind}/profile`);
  if (kind === "athlete" && session.onboardingCompleted === false && pathname !== onboardingPath && !isUnder(pathname, "/profile")) return redirect(request, onboardingPath);
  if (!access.authOnly && !hasPermission(session, access.permission)) return redirect(request, roleHomePath(session), { blocked: pathname });

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/onboarding/:path*",
    "/profile/:path*",
    "/dashboard/:path*",
    "/nutrition/:path*",
    "/training/:path*",
    "/analytics/:path*",
    "/assigned-diet/:path*",
    "/assigned-exercises/:path*",
    "/coach/:path*",
    "/admin/:path*",
    "/schema/:path*",
  ],
};
