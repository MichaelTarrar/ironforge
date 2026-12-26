import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route(null, async ({ me }) => {
  const requests = await prisma.subscriptionRequest.findMany({
    where: { userId: me.userId },
    orderBy: { createdAt: "desc" },
  });
  return ok({ requests });
});
