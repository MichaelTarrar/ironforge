export type MacroFood = {
  servingSizeG: number;
  calories: number;
  proteinG: number;
  carbohydratesG: number;
  fatG: number;
};

export function calculateLoggedMacros(food: MacroFood, quantityG: number) {
  const factor = quantityG / food.servingSizeG;
  return {
    caloriesLogged: Number((food.calories * factor).toFixed(1)),
    proteinLogged: Number((food.proteinG * factor).toFixed(1)),
    carbsLogged: Number((food.carbohydratesG * factor).toFixed(1)),
    fatLogged: Number((food.fatG * factor).toFixed(1)),
  };
}

export function thresholdTarget(value: number | null | undefined, thresholdPct: number) {
  return Number(((value ?? 0) * (thresholdPct / 100)).toFixed(1));
}

export function planThresholdMet({
  caloriesLogged,
  proteinLogged,
  caloriesTarget,
  proteinGTarget,
  thresholdPct,
}: {
  caloriesLogged: number;
  proteinLogged: number;
  caloriesTarget: number;
  proteinGTarget: number;
  thresholdPct: number;
}) {
  return caloriesLogged >= thresholdTarget(caloriesTarget, thresholdPct) && proteinLogged >= thresholdTarget(proteinGTarget, thresholdPct);
}
