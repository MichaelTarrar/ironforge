import { ok } from "@/lib/api";
import { route } from "@/lib/route";

const models = [
  "User",
  "Role",
  "Permission",
  "AthleteProfile",
  "BodyMetric",
  "FoodItem",
  "DailyNutritionLog",
  "MesocycleTemplate",
  "UserMesocycle",
  "WorkoutSession",
  "SessionSet",
  "CoachClientRelationship",
  "CoachDietPlan",
  "DietPlanDayCompletion",
  "CoachNote",
  "SubscriptionPlan",
];

export const GET = route("admin:view_all_users", async () => {
  return ok({
    models,
    notes: [
      "Nutrition logs freeze macro values at log time.",
      "Standalone workout and cardio metadata live on WorkoutSession.",
      "Coach diet plan completion is validated against logged nutrition totals.",
      "Mesocycles are status-based and retained for history.",
    ],
  });
});
