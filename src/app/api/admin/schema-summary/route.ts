import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";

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

export async function GET(request: NextRequest) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
  return ok({
    models,
    notes: [
      "Nutrition logs freeze macro values at log time.",
      "Standalone workout and cardio metadata live on WorkoutSession.",
      "Coach diet plan completion is validated against logged nutrition totals.",
      "Mesocycles are status-based and retained for history.",
    ],
  });
}
