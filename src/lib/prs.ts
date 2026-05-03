export function estimateOneRepMax(weightKg: number, repsCompleted: number) {
  return Number((weightKg * (1 + repsCompleted / 30)).toFixed(2));
}
