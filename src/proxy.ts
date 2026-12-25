import { NextResponse, type NextRequest } from "next/server";
import { hasPermission, isAthleteRole, isManagementRole, primaryRole, roleHomePath, routeAccessForPath, type AccessSession } from "@/lib/access-control";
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

function redirectToLogin(request: NextRequest) {
  const url = new URL("/login", request.url);
  url.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const token = request.cookies.get(authCookieName)?.value;
  const session = token ? await verifyJwt(token).catch(() => null) : null;

  const access = routeAccessForPath(pathname);
  if (!access) return NextResponse.next();

  if (!session) return redirectToLogin(request);

  const role = primaryRole(session.roles);
  const homePath = roleHomePath(session);
  const athleteWorkspacePaths = ["/dashboard", "/nutrition", "/training", "/analytics", "/assigned-diet", "/assigned-exercises"];

  if (isManagementRole(session) && athleteWorkspacePaths.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    return NextResponse.redirect(new URL(homePath, request.url));
  }

  if (role === "coach" && (pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/schema" || pathname.startsWith("/schema/"))) {
    return NextResponse.redirect(new URL("/coach?blocked=admin", request.url));
  }

  if (role === "admin" && (pathname === "/coach" || pathname.startsWith("/coach/"))) {
    return NextResponse.redirect(new URL("/admin?blocked=coach", request.url));
  }

  if (isAthleteRole(session) && (pathname === "/coach" || pathname.startsWith("/coach/") || pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/schema" || pathname.startsWith("/schema/"))) {
    const url = new URL("/dashboard", request.url);
    url.searchParams.set("blocked", pathname);
    return NextResponse.redirect(url);
  }

  if (isManagementRole(session) && (pathname === "/profile" || pathname.startsWith("/profile/"))) {
    return NextResponse.redirect(new URL(role === "admin" ? "/admin/profile" : "/coach/profile", request.url));
  }

  if (session.onboardingCompleted === false && isAthleteRole(session) && pathname !== onboardingPath && !pathname.startsWith("/profile")) {
    return NextResponse.redirect(new URL(onboardingPath, request.url));
  }

  if (!access.authOnly && !hasPermission(session, access.permission)) {
    const url = new URL(homePath, request.url);
    url.searchParams.set("blocked", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/onboarding/:path*",
    "/profile/:path*",
    "/dashboard/:path*",
    "/nutrition/:path*",
    "/training/:path*",
    "/analytics/:path*",
    "/coach/:path*",
    "/admin/:path*",
    "/schema/:path*",
  ],
};
