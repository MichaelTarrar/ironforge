import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";
import { exerciseSchema } from "@/lib/validators";

export const GET = route("admin:view_all_users", async ({ request }) => {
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
});

export const POST = route("admin:manage_food_db", async ({ request, me }) => {
  const input = await parseJson(request, exerciseSchema);
  const exercise = await prisma.exercise.create({
    data: {
      ...input,
      demoVideoUrl: input.demoVideoUrl || null,
      createdBy: me.userId,
      isVerified: input.isVerified ?? true,
      isPublic: input.isPublic ?? true,
    },
  });
  return ok({ exercise }, 201);
});
