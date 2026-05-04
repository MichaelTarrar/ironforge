import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
  const query = request.nextUrl.searchParams.get("query")?.trim() ?? "";
  const exercises = await prisma.exercise.findMany({
    where: query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { primaryMuscle: { contains: query, mode: "insensitive" } },
            { equipment: { contains: query, mode: "insensitive" } },
          ],
        }
      : {},
    include: { creator: { select: { displayName: true, email: true } } },
    orderBy: { name: "asc" },
    take: 100,
  });
  return ok({ exercises });
}
