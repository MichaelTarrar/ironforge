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
