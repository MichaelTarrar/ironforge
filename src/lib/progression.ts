export type LoadChange = "load_increase" | "load_reduction" | "maintain";

/** Compares reps left in reserve with the target. More than one rep off moves the load by 2.5%. */
export function recommendLoad(averageRir: number, targetRir: number): { type: LoadChange; percent: number; setChange: number } {
  if (averageRir > targetRir + 1) return { type: "load_increase", percent: 2.5, setChange: 1 };
  if (averageRir < targetRir - 1) return { type: "load_reduction", percent: -2.5, setChange: -1 };
  return { type: "maintain", percent: 0, setChange: 0 };
}
