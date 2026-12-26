import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route(null, async ({ request }) => {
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
});
