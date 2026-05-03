import type { NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { foodSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "nutrition:log_food");
  if ("error" in auth) return auth.error;
  const query = request.nextUrl.searchParams.get("query") ?? "";
  const foods = await prisma.foodItem.findMany({
    where: {
      isPublic: true,
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { brand: { contains: query, mode: "insensitive" } },
              { barcode: { equals: query } },
            ],
          }
        : {}),
    },
    orderBy: [{ isVerified: "desc" }, { name: "asc" }],
    take: 25,
  });
  return ok({ foods });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "content:submit_food");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, foodSchema);
    const food = await prisma.foodItem.create({
      data: { ...input, createdBy: auth.user.userId, dataSource: "user_submit", isVerified: false },
    });
    return ok({ food }, 201);
  } catch (error) {
    return fail(error);
  }
}
