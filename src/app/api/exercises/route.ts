import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "workout:access_basic");
  if ("error" in auth) return auth.error;
  const query = request.nextUrl.searchParams.get("query") ?? "";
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
    orderBy: { name: "asc" },
    take: 50,
  });
  return ok({ exercises });
}
