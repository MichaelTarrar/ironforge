import type { NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { exerciseSchema } from "@/lib/validators";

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

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "admin:manage_food_db");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, exerciseSchema);
    const exercise = await prisma.exercise.create({
      data: {
        ...input,
        demoVideoUrl: input.demoVideoUrl || null,
        createdBy: auth.user.userId,
        isVerified: input.isVerified ?? true,
        isPublic: input.isPublic ?? true,
      },
    });
    return ok({ exercise }, 201);
  } catch (error) {
    return fail(error);
  }
}
