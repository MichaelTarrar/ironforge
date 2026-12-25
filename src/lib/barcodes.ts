import { ConflictError } from "./api";
import { prisma } from "./prisma";

/** MongoDB unique indexes treat missing values as duplicates, so optional barcodes are checked here. */
export async function assertBarcodeFree(barcode: string | null | undefined, exceptFoodId?: string) {
  if (!barcode) return;
  const taken = await prisma.foodItem.findFirst({
    where: { barcode, ...(exceptFoodId ? { foodId: { not: exceptFoodId } } : {}) },
    select: { foodId: true },
  });
  if (taken) throw new ConflictError("Another food already uses this barcode");
}
